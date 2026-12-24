package com.digital.employment.model.security;

import com.digital.employment.model.enums.PlatformRole;

import java.util.UUID;

/**
 * 当前请求的登录身份，由 Bearer token 解析而来。
 *
 * @param sessionId     登录会话 ID，用于退出登录时撤销
 * @param tokenHash     token 的 SHA-256 摘要，不会返回给前端
 * @param departmentId  部门管理员/成员所属部门；超级管理员为空
 * @param departmentName 所属部门名称；超级管理员为空
 */
public record AuthPrincipal(
        UUID sessionId,
        String tokenHash,
        UUID userId,
        String name,
        String email,
        PlatformRole role,
        UUID departmentId,
        String departmentName
) {

    public boolean isSuperAdmin() {
        return role == PlatformRole.SUPER_ADMIN;
    }
}
