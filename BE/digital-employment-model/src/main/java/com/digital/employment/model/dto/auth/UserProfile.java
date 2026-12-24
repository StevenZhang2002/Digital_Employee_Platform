package com.digital.employment.model.dto.auth;

import com.digital.employment.model.enums.PlatformRole;

import java.util.UUID;

public record UserProfile(
        UUID id,
        String name,
        String email,
        PlatformRole role,
        DepartmentBrief department
) {
}
