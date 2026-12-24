package com.digital.employment.model.dto.department;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 超级管理员部门选择页的卡片数据。
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DepartmentSummary {

    private UUID id;
    private String name;
    private LocalDateTime createdAt;
    private long memberCount;
    private long employeeCount;
    private String adminName;
    private String adminEmail;
}
