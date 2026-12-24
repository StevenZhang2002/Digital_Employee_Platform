package com.digital.employment.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.digital.employment.common.exception.BusinessException;
import com.digital.employment.dao.mapper.DepartmentMapper;
import com.digital.employment.dao.mapper.DepartmentMemberMapper;
import com.digital.employment.dao.mapper.UserMapper;
import com.digital.employment.model.dto.department.CreateDepartmentRequest;
import com.digital.employment.model.dto.department.DepartmentSummary;
import com.digital.employment.model.entity.Department;
import com.digital.employment.model.entity.DepartmentMember;
import com.digital.employment.model.entity.User;
import com.digital.employment.service.DepartmentAdminService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class DepartmentAdminServiceImpl implements DepartmentAdminService {

    private static final String ACTIVE = "active";

    private final DepartmentMapper departmentMapper;
    private final UserMapper userMapper;
    private final DepartmentMemberMapper departmentMemberMapper;
    private final PasswordEncoder passwordEncoder;

    public DepartmentAdminServiceImpl(
            DepartmentMapper departmentMapper,
            UserMapper userMapper,
            DepartmentMemberMapper departmentMemberMapper,
            PasswordEncoder passwordEncoder
    ) {
        this.departmentMapper = departmentMapper;
        this.userMapper = userMapper;
        this.departmentMemberMapper = departmentMemberMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DepartmentSummary> listSummaries() {
        return departmentMapper.selectActiveSummaries();
    }

    @Override
    @Transactional
    public DepartmentSummary createDepartmentWithAdmin(CreateDepartmentRequest request) {
        String name = request.name().trim();
        String adminName = request.adminName().trim();
        String adminEmail = request.adminEmail().trim().toLowerCase(Locale.ROOT);

        long sameNameCount = departmentMapper.selectCount(
                new LambdaQueryWrapper<Department>()
                        .apply("lower(name) = {0}", name.toLowerCase(Locale.ROOT))
        );
        if (sameNameCount > 0) {
            throw new BusinessException(409, "部门名称已存在。");
        }
        if (userMapper.selectByEmailIgnoreCase(adminEmail) != null) {
            throw new BusinessException(409, "该邮箱已被使用。");
        }

        LocalDateTime now = LocalDateTime.now();
        Department department = Department.builder()
                .id(UUID.randomUUID())
                .name(name)
                .status(ACTIVE)
                .createdAt(now)
                .updatedAt(now)
                .build();

        User admin = User.builder()
                .id(UUID.randomUUID())
                .username(generateUsername(adminEmail))
                .email(adminEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .displayName(adminName)
                .status(ACTIVE)
                .superAdmin(false)
                .createdAt(now)
                .updatedAt(now)
                .build();

        try {
            departmentMapper.insert(department);
            userMapper.insert(admin);
            departmentMemberMapper.insert(DepartmentMember.builder()
                    .departmentId(department.getId())
                    .userId(admin.getId())
                    .role("admin")
                    .joinedAt(now)
                    .build());
        } catch (DataIntegrityViolationException exception) {
            throw new BusinessException(409, "部门名称或管理员邮箱已存在。");
        }

        return DepartmentSummary.builder()
                .id(department.getId())
                .name(department.getName())
                .createdAt(department.getCreatedAt())
                .memberCount(1)
                .employeeCount(0)
                .adminName(admin.getDisplayName())
                .adminEmail(admin.getEmail())
                .build();
    }

    /**
     * 登录只使用邮箱；username 仍保持唯一，按邮箱本地部分生成一个短且可读的账号名。
     */
    private String generateUsername(String email) {
        int at = email.indexOf('@');
        String local = at > 0 ? email.substring(0, at) : email;
        local = local.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]", "");
        if (local.isBlank()) {
            local = "admin";
        }
        if (local.length() > 40) {
            local = local.substring(0, 40);
        }
        return local + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }
}
