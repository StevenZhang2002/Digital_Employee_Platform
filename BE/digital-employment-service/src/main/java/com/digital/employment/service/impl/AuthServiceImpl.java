package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.digital.employment.common.exception.BusinessException;
import com.digital.employment.dao.mapper.AuthSessionMapper;
import com.digital.employment.dao.mapper.DepartmentMapper;
import com.digital.employment.dao.mapper.DepartmentMemberMapper;
import com.digital.employment.dao.mapper.UserMapper;
import com.digital.employment.model.dto.auth.CurrentUserResponse;
import com.digital.employment.model.dto.auth.DepartmentBrief;
import com.digital.employment.model.dto.auth.LoginRequest;
import com.digital.employment.model.dto.auth.LoginResponse;
import com.digital.employment.model.dto.auth.UserProfile;
import com.digital.employment.model.entity.AuthSession;
import com.digital.employment.model.entity.Department;
import com.digital.employment.model.entity.DepartmentMember;
import com.digital.employment.model.entity.User;
import com.digital.employment.model.enums.AuthNextStep;
import com.digital.employment.model.enums.PlatformRole;
import com.digital.employment.model.security.AuthPrincipal;
import com.digital.employment.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String ACTIVE = "active";
    private static final String ADMIN = "admin";
    private static final String ROLE_MEMBER = "member";
    private static final int TOKEN_BYTES = 32;

    private final UserMapper userMapper;
    private final DepartmentMapper departmentMapper;
    private final DepartmentMemberMapper departmentMemberMapper;
    private final AuthSessionMapper authSessionMapper;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();
    private final long sessionTtlDays;

    public AuthServiceImpl(
            UserMapper userMapper,
            DepartmentMapper departmentMapper,
            DepartmentMemberMapper departmentMemberMapper,
            AuthSessionMapper authSessionMapper,
            PasswordEncoder passwordEncoder,
            @Value("${app.auth.session-ttl-days:7}") long sessionTtlDays
    ) {
        this.userMapper = userMapper;
        this.departmentMapper = departmentMapper;
        this.departmentMemberMapper = departmentMemberMapper;
        this.authSessionMapper = authSessionMapper;
        this.passwordEncoder = passwordEncoder;
        this.sessionTtlDays = sessionTtlDays;
    }

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        User user = userMapper.selectByEmailIgnoreCase(email);
        if (user == null || user.getPasswordHash() == null
                || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException(401, "邮箱或密码不正确。");
        }
        if (!ACTIVE.equals(user.getStatus())) {
            throw new BusinessException(403, "账号已停用，请联系超级管理员。");
        }

        PlatformRole role;
        Department department = null;
        if (Boolean.TRUE.equals(user.getSuperAdmin())) {
            role = PlatformRole.SUPER_ADMIN;
        } else {
            Membership membership = resolveMembership(user.getId());
            if (membership == null) {
                throw new BusinessException(403, "账号尚未加入可用部门。");
            }
            department = membership.department();
            role = ADMIN.equals(membership.role()) ? PlatformRole.ADMIN : PlatformRole.MEMBER;
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusDays(sessionTtlDays);
        String token = generateToken();
        AuthSession session = AuthSession.builder()
                .id(UUID.randomUUID())
                .userId(user.getId())
                .tokenHash(sha256(token))
                .expiresAt(expiresAt)
                .createdAt(now)
                .build();
        authSessionMapper.insert(session);

        userMapper.update(null, new LambdaUpdateWrapper<User>()
                .eq(User::getId, user.getId())
                .set(User::getLastLoginAt, now)
                .set(User::getUpdatedAt, now));

        UserProfile profile = toProfile(user, role, department);
        return new LoginResponse(token, "Bearer", expiresAt, profile, nextStep(role));
    }

    @Override
    @Transactional(readOnly = true)
    public CurrentUserResponse currentUser(AuthPrincipal principal) {
        DepartmentBrief department = principal.departmentId() == null
                ? null
                : new DepartmentBrief(principal.departmentId(), principal.departmentName());
        UserProfile profile = new UserProfile(
                principal.userId(),
                principal.name(),
                principal.email(),
                principal.role(),
                department
        );
        return new CurrentUserResponse(profile, nextStep(principal.role()));
    }

    @Override
    @Transactional(readOnly = true)
    public AuthPrincipal authenticate(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        AuthSession session = authSessionMapper.findActiveByTokenHash(sha256(token));
        if (session == null) {
            return null;
        }
        User user = userMapper.selectById(session.getUserId());
        if (user == null || !ACTIVE.equals(user.getStatus())) {
            return null;
        }

        String displayName = displayName(user);
        if (Boolean.TRUE.equals(user.getSuperAdmin())) {
            return new AuthPrincipal(
                    session.getId(),
                    session.getTokenHash(),
                    user.getId(),
                    displayName,
                    user.getEmail(),
                    PlatformRole.SUPER_ADMIN,
                    null,
                    null
            );
        }

        Membership membership = resolveMembership(user.getId());
        if (membership == null) {
            return null;
        }
        PlatformRole role = ADMIN.equals(membership.role()) ? PlatformRole.ADMIN : PlatformRole.MEMBER;
        return new AuthPrincipal(
                session.getId(),
                session.getTokenHash(),
                user.getId(),
                displayName,
                user.getEmail(),
                role,
                membership.department().getId(),
                membership.department().getName()
        );
    }

    @Override
    @Transactional
    public void logout(AuthPrincipal principal) {
        if (principal != null) {
            authSessionMapper.revokeById(principal.sessionId());
        }
    }

    private Membership resolveMembership(UUID userId) {
        List<DepartmentMember> memberships = departmentMemberMapper.selectList(
                new LambdaQueryWrapper<DepartmentMember>()
                        .eq(DepartmentMember::getUserId, userId)
                        .orderByAsc(DepartmentMember::getJoinedAt)
        );
        for (DepartmentMember membership : memberships) {
            Department department = departmentMapper.selectById(membership.getDepartmentId());
            if (department != null && ACTIVE.equals(department.getStatus())) {
                String role = ROLE_MEMBER.equals(membership.getRole()) ? ROLE_MEMBER : ADMIN;
                return new Membership(department, role);
            }
        }
        return null;
    }

    private AuthNextStep nextStep(PlatformRole role) {
        if (role != PlatformRole.SUPER_ADMIN) {
            return AuthNextStep.WORKSPACE;
        }
        long departmentCount = departmentMapper.selectCount(
                new LambdaQueryWrapper<Department>().eq(Department::getStatus, ACTIVE)
        );
        return departmentCount == 0 ? AuthNextStep.ONBOARDING : AuthNextStep.DEPARTMENT_PICKER;
    }

    private UserProfile toProfile(User user, PlatformRole role, Department department) {
        DepartmentBrief departmentBrief = department == null
                ? null
                : new DepartmentBrief(department.getId(), department.getName());
        return new UserProfile(
                user.getId(),
                displayName(user),
                user.getEmail(),
                role,
                departmentBrief
        );
    }

    private String displayName(User user) {
        if (user.getDisplayName() != null && !user.getDisplayName().isBlank()) {
            return user.getDisplayName();
        }
        if (user.getUsername() != null && !user.getUsername().isBlank()) {
            return user.getUsername();
        }
        return user.getEmail();
    }

    private String generateToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    private record Membership(Department department, String role) {
    }
}
