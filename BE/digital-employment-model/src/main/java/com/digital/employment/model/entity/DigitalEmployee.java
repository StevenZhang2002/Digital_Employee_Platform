package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 数字员工表
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("digital_employees")
public class DigitalEmployee {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID departmentId;

    private UUID createdByUserId;

    private String name;

    private String jobTitle;

    private String avatarUrl;

    private String description;

    /** 系统提示词 */
    private String systemPrompt;

    /** soul：使命、性格、语气、行为边界（Markdown），运行时与 systemPrompt 一起放入提示词 */
    private String soul;

    /** 默认模型提供商 */
    private String modelProvider;

    /** 默认模型名称 */
    private String modelName;

    /** 状态：draft / active / disabled */
    private String status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
