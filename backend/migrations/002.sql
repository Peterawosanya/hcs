CREATE TABLE IF NOT EXISTS hcs_profiles (
 owner uuid PRIMARY KEY REFERENCES hcs_users ON DELETE CASCADE,
 details text NOT NULL, state text NOT NULL DEFAULT 'draft'
 CHECK(state IN ('draft','submitted','approved','declined')),
 reason text, updated timestamptz NOT NULL DEFAULT now(),
 reviewer uuid REFERENCES hcs_users, CHECK(reviewer IS DISTINCT FROM owner)
);
CREATE INDEX IF NOT EXISTS profile_review ON hcs_profiles(state,updated);
CREATE TABLE IF NOT EXISTS hcs_identity (
 owner uuid REFERENCES hcs_profiles ON DELETE CASCADE,
 method text NOT NULL CHECK(method IN ('bvn','nin')),
 reference uuid UNIQUE NOT NULL, provider_id uuid UNIQUE,
 consented timestamptz NOT NULL DEFAULT now(), state text NOT NULL,
 link text, expires timestamptz, PRIMARY KEY(owner,method)
);
CREATE TABLE IF NOT EXISTS hcs_credit_reviews (
 owner uuid PRIMARY KEY REFERENCES hcs_profiles ON DELETE CASCADE,
 consented timestamptz NOT NULL DEFAULT now(), expires timestamptz NOT NULL,
 summary text NOT NULL
);
ALTER TABLE hcs_audit ADD COLUMN IF NOT EXISTS subject uuid;
ALTER TABLE hcs_users ADD COLUMN IF NOT EXISTS credit_access boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS audit_subject ON hcs_audit(subject,created);