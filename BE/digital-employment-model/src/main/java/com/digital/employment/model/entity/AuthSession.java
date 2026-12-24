package com.digital.employment.model.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * 登录会话。接口只下发原始 token，数据库只保存其 SHA-256 摘要。
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("auth_sessions")
public class AuthSession {

    @TableId(type = IdType.ASSIGN_UUID)
    private UUID id;

    private UUID userId;

    private String tokenHash;

    private LocalDateTime expiresAt;

    private LocalDateTime createdAt;

    private LocalDateTime revokedAt;
}
