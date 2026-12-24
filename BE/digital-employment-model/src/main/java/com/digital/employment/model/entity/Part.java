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
 * 消息部件表（消息的内容分段）
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName(value = "parts", autoResultMap = true)
public class Part {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID messageId;

    /** 部件在消息中的序号 */
    private Integer seq;

    /** 类型：text / reasoning / tool_call / tool_result / attachment 等 */
    private String partType;

    /** 文本内容（text / reasoning 时有值） */
    private String content;

    /** 结构化数据载荷（JSONB） */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private Map<String, Object> data;

    /** 状态：pending / streaming / completed / failed / cancelled */
    private String status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;
}
