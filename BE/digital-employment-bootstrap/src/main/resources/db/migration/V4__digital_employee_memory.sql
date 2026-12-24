-- 数字员工的 soul 与长期记忆

-- soul：记录“它是谁”（使命、性格、语气、行为边界），内容为 Markdown。
-- 运行时与 system_prompt（“它要做什么”）拼接后放入提示词；长期记忆不会写回这里。
ALTER TABLE digital_employees
    ADD COLUMN soul TEXT NOT NULL DEFAULT '',
    ADD CONSTRAINT chk_digital_employees_soul_length
        CHECK (char_length(soul) <= 4000);

-- 长期记忆：一条记忆一行，按数字员工（及可选的用户）归属。
CREATE TABLE digital_employee_memories (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id         UUID NOT NULL,
    digital_employee_id   UUID NOT NULL,

    -- 为空表示该数字员工的通用记忆；有值表示只属于该用户。
    subject_user_id       UUID REFERENCES users(id) ON DELETE CASCADE,

    content               TEXT NOT NULL,
    -- 一行摘要，用于判断相关性。
    summary               TEXT NOT NULL DEFAULT '',
    -- user / feedback / project / reference
    memory_type           VARCHAR(16) NOT NULL DEFAULT 'project'
                          CHECK (memory_type IN ('user', 'feedback', 'project', 'reference')),
    importance            SMALLINT NOT NULL DEFAULT 3
                          CHECK (importance BETWEEN 1 AND 5),

    status                VARCHAR(16) NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'archived')),
    -- 被哪条新记忆取代；旧记录保留，不做物理删除。
    superseded_by         UUID REFERENCES digital_employee_memories(id) ON DELETE SET NULL,

    source_session_id     UUID REFERENCES sessions(id) ON DELETE SET NULL,
    source_message_id     UUID REFERENCES messages(id) ON DELETE SET NULL,

    last_recalled_at      TIMESTAMPTZ,
    recall_count          INTEGER NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- 记忆必须与所属数字员工在同一个部门。
    CONSTRAINT fk_memories_employee_department
        FOREIGN KEY (digital_employee_id, department_id)
        REFERENCES digital_employees (id, department_id) ON DELETE CASCADE
);

CREATE INDEX idx_memories_recall
    ON digital_employee_memories
        (digital_employee_id, subject_user_id, status, importance DESC, created_at DESC);

CREATE INDEX idx_memories_source_message
    ON digital_employee_memories (source_message_id);
