package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 数字员工长期记忆（一条记忆一行）
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("digital_employee_memories")
public class DigitalEmployeeMemory {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID departmentId;

    private UUID digitalEmployeeId;

    /** 为空表示该数字员工的通用记忆 */
    private UUID subjectUserId;

    private String content;

    /** 一行摘要，用于判断相关性 */
    private String summary;

    /** user / feedback / project / reference，见 {@link com.digital.employment.model.enums.MemoryType} */
    private String memoryType;

    /** 1-5 */
    private Integer importance;

    /** active / archived，见 {@link com.digital.employment.model.enums.MemoryStatus} */
    private String status;

    /** 取代本条记忆的新记忆 ID */
    private UUID supersededBy;

    private UUID sourceSessionId;

    private UUID sourceMessageId;

    private LocalDateTime lastRecalledAt;

    private Integer recallCount;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
