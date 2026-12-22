CREATE TABLE IF NOT EXISTS authkestra.he4rt_subjects (
    account_id bigint PRIMARY KEY CHECK (account_id > 0),
    subject uuid NOT NULL UNIQUE DEFAULT gen_random_uuid()
);

-- The user table belongs to the application's migrations. Expose no profile data.
CREATE OR REPLACE VIEW authkestra.he4rt_active_identities AS
SELECT id AS account_id, identity_version
FROM public.users
WHERE suspended_at IS NULL;

CREATE TABLE IF NOT EXISTS authkestra.he4rt_code_versions (
    code varchar(255) PRIMARY KEY REFERENCES authkestra.oauth_codes(code) ON DELETE CASCADE,
    identity_version bigint NOT NULL
);
ALTER TABLE authkestra.he4rt_code_versions ADD COLUMN IF NOT EXISTS device varchar(64);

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
-- Older tokens have no proof of version. They expire without being accepted again.
ALTER TABLE authkestra.he4rt_access ADD COLUMN IF NOT EXISTS identity_version bigint;
ALTER TABLE authkestra.he4rt_access ADD COLUMN IF NOT EXISTS device varchar(64);
CREATE INDEX IF NOT EXISTS he4rt_access_expiry ON authkestra.he4rt_access(expires_at);
CREATE INDEX IF NOT EXISTS he4rt_codes_expiry ON authkestra.oauth_codes(expires_at);

-- The product's session outlives the token and can be checked independently of consent.
CREATE TABLE IF NOT EXISTS authkestra.he4rt_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    subject uuid NOT NULL REFERENCES authkestra.he4rt_subjects(subject) ON DELETE CASCADE,
    client_id varchar(255) NOT NULL REFERENCES authkestra.oauth_clients(client_id) ON DELETE CASCADE,
    identity_version bigint NOT NULL,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS he4rt_sessions_expiry ON authkestra.he4rt_sessions(expires_at);
ALTER TABLE authkestra.he4rt_sessions ADD COLUMN IF NOT EXISTS device varchar(64);

ALTER TABLE authkestra.he4rt_grants ADD COLUMN IF NOT EXISTS generation uuid NOT NULL DEFAULT gen_random_uuid();

-- One transaction for the application and the issuer, even if the signing process is offline.
CREATE OR REPLACE FUNCTION authkestra.he4rt_withdraw(owner_id bigint, client text, expected uuid)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE
    removed boolean;
BEGIN
    PERFORM 1 FROM authkestra.oauth_clients WHERE client_id=client FOR UPDATE;
    DELETE FROM authkestra.he4rt_grants g USING authkestra.he4rt_subjects s
        WHERE s.account_id=owner_id AND g.client_id=client AND g.subject=s.subject
        AND (expected IS NULL OR g.generation=expected);
    removed := FOUND;
    IF removed OR expected IS NULL THEN
        DELETE FROM authkestra.oauth_codes c USING authkestra.he4rt_subjects s
            WHERE s.account_id=owner_id AND c.client_id=client AND c.identity->>'external_id'=s.subject::text;
    END IF;
    RETURN removed;
END;
$$;
CREATE TABLE IF NOT EXISTS authkestra.he4rt_imports (source text PRIMARY KEY);
