package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 会话表
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("sessions")
public class Session {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID departmentId;

    private UUID digitalEmployeeId;

    private UUID userId;

    private String title;

    /** 会话级模型覆盖，NULL 表示使用数字员工的默认模型 */
    private String modelProvider;

    private String modelName;

    /** 状态：active / archived */
    private String status;

    /** 当前选中的叶子消息 ID（分支指针） */
    private UUID currentMessageId;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;

    private LocalDateTime archivedAt;
}
