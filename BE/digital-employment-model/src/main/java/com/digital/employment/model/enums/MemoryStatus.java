package com.digital.employment.model.enums;

import java.util.Locale;

/**
 * 长期记忆状态。
 */
public enum MemoryStatus {
    ACTIVE,
    ARCHIVED;

    public String value() {
        return name().toLowerCase(Locale.ROOT);
    }
}
