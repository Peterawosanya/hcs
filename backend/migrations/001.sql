CREATE TABLE IF NOT EXISTS hcs_users (
 id uuid PRIMARY KEY, phone_key text UNIQUE NOT NULL, email_key text UNIQUE NOT NULL,
 contact text NOT NULL, pin_hash text NOT NULL, role text NOT NULL DEFAULT 'customer'
 CHECK (role IN ('customer','reviewer')), version integer NOT NULL DEFAULT 1,
 created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hcs_sessions (
 token text PRIMARY KEY, id uuid UNIQUE NOT NULL, owner uuid REFERENCES hcs_users ON DELETE CASCADE,
 device text NOT NULL, created timestamptz DEFAULT now(), seen timestamptz DEFAULT now(),
 expires timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS session_owner ON hcs_sessions(owner);
CREATE TABLE IF NOT EXISTS hcs_challenges (
 token text PRIMARY KEY, kind text NOT NULL, payload text NOT NULL,
 tries int DEFAULT 0, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS hcs_limits (
 bucket text PRIMARY KEY, hits integer NOT NULL, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS hcs_passkeys (
 credential text PRIMARY KEY, owner uuid NOT NULL REFERENCES hcs_users ON DELETE CASCADE,
 public_key text NOT NULL, counter bigint NOT NULL, created timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hcs_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor uuid, event text NOT NULL,
 created timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hcs_sandbox_checks (
 id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES hcs_users ON DELETE CASCADE,
 method text NOT NULL CHECK(method IN ('bvn','nin')), status text NOT NULL,
 created timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS checks_owner ON hcs_sandbox_checks(owner,created);