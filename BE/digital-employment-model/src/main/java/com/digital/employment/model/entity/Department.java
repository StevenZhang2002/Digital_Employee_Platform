package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 部门表
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("departments")
public class Department {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    /** 父部门 ID，顶级为 null */
    private UUID parentId;

    private String name;

    private String status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
