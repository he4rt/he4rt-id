CREATE TABLE IF NOT EXISTS authkestra.he4rt_subjects (
    account_id bigint PRIMARY KEY CHECK (account_id > 0),
    subject uuid NOT NULL UNIQUE DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS authkestra.he4rt_grants (
    subject uuid NOT NULL REFERENCES authkestra.he4rt_subjects(subject) ON DELETE CASCADE,
    client_id varchar(255) NOT NULL REFERENCES authkestra.oauth_clients(client_id) ON DELETE CASCADE,
    granted_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (subject, client_id)
);

CREATE TABLE IF NOT EXISTS authkestra.he4rt_access (
    jti text PRIMARY KEY,
    subject uuid NOT NULL,
    client_id varchar(255) NOT NULL,
    expires_at timestamptz NOT NULL,
    FOREIGN KEY (subject, client_id) REFERENCES authkestra.he4rt_grants(subject, client_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS he4rt_access_expiry ON authkestra.he4rt_access(expires_at);
CREATE INDEX IF NOT EXISTS he4rt_codes_expiry ON authkestra.oauth_codes(expires_at);
