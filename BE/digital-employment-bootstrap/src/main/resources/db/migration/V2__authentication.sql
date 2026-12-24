-- 登录与超级管理员支持

ALTER TABLE users
    ADD COLUMN is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN last_login_at TIMESTAMPTZ;

-- 部门名称不区分大小写唯一，避免超级管理员的部门卡片出现重名。
CREATE UNIQUE INDEX uq_departments_name_ci
    ON departments (lower(name));

-- 登录会话只保存原始 token 的 SHA-256 摘要；原始 token 只在登录响应中出现一次。
CREATE TABLE auth_sessions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ,

    CONSTRAINT uq_auth_sessions_token_hash UNIQUE (token_hash)
);

CREATE INDEX idx_auth_sessions_user
    ON auth_sessions (user_id);

CREATE INDEX idx_auth_sessions_expires
    ON auth_sessions (expires_at);
