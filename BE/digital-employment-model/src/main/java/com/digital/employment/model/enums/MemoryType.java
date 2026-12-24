package com.digital.employment.model.enums;

import java.util.Locale;

/**
 * 长期记忆类型。
 */
public enum MemoryType {
    /** 用户是谁、偏好是什么 */
    USER,
    /** 用户纠正过的工作方式（应包含原因和以后怎么做） */
    FEEDBACK,
    /** 业务事实、流程、约束 */
    PROJECT,
    /** 外部资源指引 */
    REFERENCE;

    /**
     * 按数据库中的小写名称解析；不区分大小写，未知时返回 null。
     */
    public static MemoryType fromValue(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    public String value() {
        return name().toLowerCase(Locale.ROOT);
    }
}
