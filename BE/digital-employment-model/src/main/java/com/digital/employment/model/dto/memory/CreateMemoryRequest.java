package com.digital.employment.model.dto.memory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * 新增一条长期记忆的请求参数。
 *
 * @param subjectUserId  为空表示该数字员工的通用记忆
 * @param importance     1-5，为空时取 3
 * @param memoryType     user / feedback / project / reference，为空时取 project
 */
public record CreateMemoryRequest(
        @NotBlank(message = "记忆内容不能为空。")
        @Size(max = 4000, message = "记忆内容不能超过 4000 个字符。")
        String content,

        @Size(max = 200, message = "摘要不能超过 200 个字符。")
        String summary,

        String memoryType,

        Integer importance,

        UUID subjectUserId,

        UUID sourceSessionId,

        UUID sourceMessageId
) {
}
