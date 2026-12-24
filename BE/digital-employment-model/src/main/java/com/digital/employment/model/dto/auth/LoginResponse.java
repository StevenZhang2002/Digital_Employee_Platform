package com.digital.employment.model.dto.auth;

import com.digital.employment.model.enums.AuthNextStep;

import java.time.LocalDateTime;

public record LoginResponse(
        String token,
        String tokenType,
        LocalDateTime expiresAt,
        UserProfile user,
        AuthNextStep next
) {
}
