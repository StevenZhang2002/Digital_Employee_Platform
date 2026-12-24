package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 上下文压缩检查点表
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("session_checkpoints")
public class SessionCheckpoint {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID sessionId;

    /** 该检查点覆盖到的消息 ID */
    private UUID coversThroughMessageId;

    /** 累积压缩摘要 */
    private String summary;

    /** 生成摘要使用的模型 */
    private String summaryModelProvider;

    private String summaryModelName;

    /** 压缩前 token 数 */
    private Integer tokensBefore;

    /** 压缩后 token 数 */
    private Integer tokensAfter;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
}
