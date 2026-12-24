package com.digital.employment.model.dto.department;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateDepartmentRequest(
        @NotBlank(message = "请输入部门名称。")
        @Size(max = 100, message = "部门名称不能超过 100 个字符。")
        String name,

        @NotBlank(message = "请输入管理员姓名。")
        @Size(max = 100, message = "管理员姓名不能超过 100 个字符。")
        String adminName,

        @NotBlank(message = "请输入管理员邮箱。")
        @Email(message = "管理员邮箱格式不正确。")
        @Size(max = 320, message = "管理员邮箱不能超过 320 个字符。")
        String adminEmail,

        @NotBlank(message = "请输入管理员密码。")
        @Size(min = 8, max = 72, message = "密码长度必须在 8 到 72 个字符之间。")
        String password
) {
}
