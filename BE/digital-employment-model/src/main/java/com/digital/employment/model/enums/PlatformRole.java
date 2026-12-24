package com.digital.employment.model.enums;

/**
 * 登录身份。部门内角色只有 ADMIN / MEMBER；SUPER_ADMIN 是平台级身份。
 */
public enum PlatformRole {
    SUPER_ADMIN,
    ADMIN,
    MEMBER
}
