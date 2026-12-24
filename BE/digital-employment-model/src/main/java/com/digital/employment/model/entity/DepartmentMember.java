package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 部门成员关联表（联合主键：department_id + user_id）
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("department_members")
public class DepartmentMember {

    private UUID departmentId;

    private UUID userId;

    /** 角色：admin / member */
    private String role;

    private LocalDateTime joinedAt;
}
