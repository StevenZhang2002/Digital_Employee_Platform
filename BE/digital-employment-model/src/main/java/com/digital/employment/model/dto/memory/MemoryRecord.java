package com.digital.employment.model.dto.memory;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 返回给上层的一条长期记忆。
 */
public record MemoryRecord(
        UUID id,
        UUID digitalEmployeeId,
        UUID departmentId,
        UUID subjectUserId,
        String content,
        String summary,
        String memoryType,
        int importance,
        String status,
        UUID supersededBy,
        UUID sourceSessionId,
        UUID sourceMessageId,
        LocalDateTime lastRecalledAt,
        int recallCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
