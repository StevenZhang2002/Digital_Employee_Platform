package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/**
 * 消息表（支持分支对话）
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName(value = "messages", autoResultMap = true)
public class Message {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID sessionId;

    /** 父消息 ID，用于分支 */
    private UUID parentId;

    /** 消息在会话中的序号（1-based） */
    private Long seq;

    /** 角色：system / user / assistant */
    private String role;

    /** 状态：pending / streaming / completed / failed / cancelled */
    private String status;

    /** 实际使用的模型提供商 */
    private String modelProvider;

    private String modelName;

    /** Token 用量统计（JSONB） */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private Map<String, Object> usage;

    /** 错误信息（JSONB） */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private Map<String, Object> error;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;

    private LocalDateTime completedAt;
}
