package com.digital.employment.web.controller;

import com.digital.employment.common.result.Result;
import com.digital.employment.model.dto.auth.CurrentUserResponse;
import com.digital.employment.model.dto.auth.LoginRequest;
import com.digital.employment.model.dto.auth.LoginResponse;
import com.digital.employment.model.security.AuthPrincipal;
import com.digital.employment.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public Result<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return Result.success(authService.login(request));
    }

    @GetMapping("/me")
    public Result<CurrentUserResponse> me(@AuthenticationPrincipal AuthPrincipal principal) {
        return Result.success(authService.currentUser(principal));
    }

    @PostMapping("/logout")
    public Result<Void> logout(@AuthenticationPrincipal AuthPrincipal principal) {
        authService.logout(principal);
        return Result.success();
    }
}
