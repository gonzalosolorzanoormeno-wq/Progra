-- migrate:up
CREATE TABLE user_action_tokens (
    id SERIAL PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    purpose VARCHAR(30) NOT NULL CHECK (purpose IN ('password_reset', 'coordinator_invitation')),
    correo VARCHAR(150) NOT NULL,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    created_by INT REFERENCES users(id) ON DELETE SET NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX user_action_tokens_account_idx
    ON user_action_tokens (correo, purpose);

-- migrate:down
DROP TABLE IF EXISTS user_action_tokens;
