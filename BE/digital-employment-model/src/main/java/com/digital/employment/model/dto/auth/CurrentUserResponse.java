package com.digital.employment.model.dto.auth;

import com.digital.employment.model.enums.AuthNextStep;

public record CurrentUserResponse(UserProfile user, AuthNextStep next) {
}
