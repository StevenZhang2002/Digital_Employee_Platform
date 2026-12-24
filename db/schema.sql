-- Digital Employment Platform
-- Core conversation schema for PostgreSQL 15+
--
-- Relationship summary:
--   departments 1 - N department_members N - 1 users
--   departments 1 - N digital_employees 1 - N sessions
--   departments 1 - N sessions
--   users       1 - N sessions
--   sessions    1 - N messages 1 - N parts
--   sessions    1 - N session_checkpoints
--   messages    1 - N messages (parent_id, for branching)

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Departments, users, department membership
-- ---------------------------------------------------------------------------

CREATE TABLE departments (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id  UUID REFERENCES departments(id) ON DELETE RESTRICT,
    name       VARCHAR(100) NOT NULL,
    status     VARCHAR(16) NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'disabled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_departments_not_self_parent
        CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX idx_departments_parent
    ON departments (parent_id);

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username      VARCHAR(64)  NOT NULL,
    email         VARCHAR(320),
    password_hash TEXT,                          -- nullable for third-party login
    display_name  VARCHAR(100),
    avatar_url    TEXT,
    status        VARCHAR(16) NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'disabled')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_users_username_ci
    ON users (lower(username));
CREATE UNIQUE INDEX uq_users_email_ci
    ON users (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE department_members (
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role          VARCHAR(16) NOT NULL
                  CHECK (role IN ('admin', 'member')),
    joined_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (department_id, user_id)
);

CREATE INDEX idx_department_members_user
    ON department_members (user_id);

-- ---------------------------------------------------------------------------
-- 2. Digital employees
-- ---------------------------------------------------------------------------

CREATE TABLE digital_employees (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id      UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name               VARCHAR(100) NOT NULL,
    job_title          VARCHAR(100),
    avatar_url         TEXT,
    description        TEXT,
    system_prompt      TEXT NOT NULL,
    model_provider     VARCHAR(64),               -- default model for the employee
    model_name         VARCHAR(128),
    status             VARCHAR(16) NOT NULL DEFAULT 'draft'
                       CHECK (status IN ('draft', 'active', 'disabled')),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Referenced by sessions to ensure session and employee share a department.
    CONSTRAINT uq_digital_employees_id_department
        UNIQUE (id, department_id)
);

CREATE INDEX idx_digital_employees_department
    ON digital_employees (department_id, status);

-- ---------------------------------------------------------------------------
-- 3. Sessions
-- ---------------------------------------------------------------------------

CREATE TABLE sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id       UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    digital_employee_id UUID NOT NULL,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    title               VARCHAR(200) NOT NULL DEFAULT '新对话',

    -- Session-level model override. NULL means use the employee's default.
    model_provider      VARCHAR(64),
    model_name          VARCHAR(128),

    status              VARCHAR(16) NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'archived')),
    current_message_id  UUID,                     -- selected leaf of the current branch

    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    archived_at         TIMESTAMPTZ,

    CONSTRAINT fk_sessions_employee_department
        FOREIGN KEY (digital_employee_id, department_id)
        REFERENCES digital_employees (id, department_id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user_updated
    ON sessions (user_id, updated_at DESC);

CREATE INDEX idx_sessions_employee_updated
    ON sessions (digital_employee_id, updated_at DESC);

CREATE INDEX idx_sessions_department_updated
    ON sessions (department_id, updated_at DESC);

-- ---------------------------------------------------------------------------
-- 4. Messages
-- ---------------------------------------------------------------------------

CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    parent_id       UUID,                          -- previous message; enables branches

    seq             BIGINT NOT NULL,               -- 1-based order inside a session
    role            VARCHAR(16) NOT NULL
                    CHECK (role IN ('system', 'user', 'assistant')),
    status          VARCHAR(16) NOT NULL DEFAULT 'completed'
                    CHECK (status IN ('pending', 'streaming', 'completed',
                                      'failed', 'cancelled')),

    model_provider  VARCHAR(64),                   -- model actually used
    model_name      VARCHAR(128),
    usage           JSONB NOT NULL DEFAULT '{}'::jsonb,
    error           JSONB,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at    TIMESTAMPTZ,

    CONSTRAINT uq_messages_session_seq UNIQUE (session_id, seq),
    CONSTRAINT uq_messages_id_session UNIQUE (id, session_id),

    CONSTRAINT chk_messages_not_self_parent
        CHECK (parent_id IS NULL OR parent_id <> id),

    -- The parent must belong to the same session.
    CONSTRAINT fk_messages_parent
        FOREIGN KEY (parent_id, session_id)
        REFERENCES messages (id, session_id) ON DELETE CASCADE
);

CREATE INDEX idx_messages_children
    ON messages (session_id, parent_id, seq);

-- ---------------------------------------------------------------------------
-- 5. Message parts
-- ---------------------------------------------------------------------------

CREATE TABLE parts (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    seq        INTEGER NOT NULL,                   -- order inside a message

    -- text / reasoning / tool_call / tool_result / attachment ...
    -- Intentionally not constrained to a fixed list because new part types
    -- will be added without a schema migration.
    part_type  VARCHAR(32) NOT NULL,

    content    TEXT,                               -- text / reasoning body
    data       JSONB NOT NULL DEFAULT '{}'::jsonb,  -- structured payload

    status     VARCHAR(16) NOT NULL DEFAULT 'completed'
               CHECK (status IN ('pending', 'streaming', 'completed',
                                 'failed', 'cancelled')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_parts_message_seq UNIQUE (message_id, seq)
);

-- ---------------------------------------------------------------------------
-- 6. Context compaction checkpoints
-- ---------------------------------------------------------------------------

CREATE TABLE session_checkpoints (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id                UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    covers_through_message_id UUID NOT NULL,

    summary                   TEXT NOT NULL,       -- cumulative compacted summary
    summary_model_provider    VARCHAR(64),
    summary_model_name        VARCHAR(128),
    tokens_before             INTEGER,
    tokens_after              INTEGER,

    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_checkpoints_session_through
        UNIQUE (session_id, covers_through_message_id),

    -- The covered boundary must belong to the same session.
    CONSTRAINT fk_checkpoints_through_message
        FOREIGN KEY (covers_through_message_id, session_id)
        REFERENCES messages (id, session_id) ON DELETE CASCADE
);

CREATE INDEX idx_checkpoints_through_message
    ON session_checkpoints (covers_through_message_id, session_id);

-- ---------------------------------------------------------------------------
-- 7. Current branch pointer
-- ---------------------------------------------------------------------------

-- The composite FK makes sure current_message_id belongs to this session.
-- ON DELETE SET NULL (column) requires PostgreSQL 15+.
ALTER TABLE sessions
    ADD CONSTRAINT fk_sessions_current_message
    FOREIGN KEY (current_message_id, id)
    REFERENCES messages (id, session_id)
    ON DELETE SET NULL (current_message_id);

COMMIT;
