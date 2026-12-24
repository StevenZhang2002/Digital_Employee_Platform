package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 用户表
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("users")
public class User {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private String username;

    private String email;

    /** 密码哈希，第三方登录时可为空 */
    private String passwordHash;

    private String displayName;

    private String avatarUrl;

    private String status;

    /** 平台级超级管理员；不属于任何部门也可以进入所有部门 */
    @TableField("is_super_admin")
    private Boolean superAdmin;

    private LocalDateTime lastLoginAt;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
