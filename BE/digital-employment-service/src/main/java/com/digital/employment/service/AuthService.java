package com.digital.employment.service;

import com.digital.employment.model.dto.auth.CurrentUserResponse;
import com.digital.employment.model.dto.auth.LoginRequest;
import com.digital.employment.model.dto.auth.LoginResponse;
import com.digital.employment.model.security.AuthPrincipal;

/**
 * 登录、当前用户和退出登录。
 */
public interface AuthService {

    LoginResponse login(LoginRequest request);

    CurrentUserResponse currentUser(AuthPrincipal principal);

    /**
     * 根据原始 Bearer token 查找可用会话和用户；无效时返回 null。
     */
    AuthPrincipal authenticate(String token);

    void logout(AuthPrincipal principal);
}
