-- 本地演示用超级管理员账号：
--   email:    super@company.cn
--   password: superadmin123
-- 仅用于本地演示；生产环境应替换密码或删除此种子数据。

INSERT INTO users (
    id,
    username,
    email,
    password_hash,
    display_name,
    status,
    is_super_admin,
    created_at,
    updated_at
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'superadmin',
    'super@company.cn',
    '$2y$12$2Wmm.2MlGlkFLioTPwqgpudLynIdPzJczczw/R9SZBCymlzbwosgW',
    '平台管理员',
    'active',
    TRUE,
    now(),
    now()
)
ON CONFLICT DO NOTHING;
