-- Supabase Data API roles must never have direct access to the Heritage tables.
-- Use the same transaction as the schema creation. Leave unrelated tables alone.
DO $protect$
DECLARE
  t text;
  r text;
BEGIN
  IF to_regrole('anon') IS NULL OR to_regrole('authenticated') IS NULL THEN
    RETURN;
  END IF;
  FOREACH t IN ARRAY ARRAY[
    'hcs_users','hcs_sessions','hcs_challenges','hcs_limits','hcs_passkeys',
    'hcs_audit','hcs_sandbox_checks','hcs_profiles','hcs_identity','hcs_credit_reviews'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC',t);
    FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
      IF to_regrole(r) IS NOT NULL THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I',t,r);
      END IF;
    END LOOP;
  END LOOP;
  IF to_regclass('hcs_audit_id_seq') IS NOT NULL THEN
    REVOKE ALL ON SEQUENCE hcs_audit_id_seq FROM PUBLIC,anon,authenticated;
    IF to_regrole('service_role') IS NOT NULL THEN
      REVOKE ALL ON SEQUENCE hcs_audit_id_seq FROM service_role;
    END IF;
  END IF;
END
$protect$;