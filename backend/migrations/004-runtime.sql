-- Operator-only, once per isolated HCS database. This is NOT run by application startup.
-- Run as the table owner. Set a password separately with a private credential prompt.
DO $runtime$
DECLARE
  target text;
BEGIN
  IF to_regrole('hcs_runtime') IS NOT NULL THEN
    RAISE EXCEPTION 'Existing hcs_runtime must be reviewed separately';
  END IF;
  IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity AND c.relname IN
      ('hcs_users','hcs_sessions','hcs_challenges','hcs_limits','hcs_passkeys','hcs_audit',
       'hcs_sandbox_checks','hcs_profiles','hcs_identity','hcs_credit_reviews'))<>10 THEN
    RAISE EXCEPTION 'Expected ten RLS-enabled tables from migrations 001 to 003';
  END IF;
  CREATE ROLE hcs_runtime LOGIN NOINHERIT;
  GRANT USAGE ON SCHEMA public TO hcs_runtime;
  GRANT SELECT ON public.hcs_users,public.hcs_profiles,public.hcs_identity,
    public.hcs_audit,public.hcs_credit_reviews TO hcs_runtime;
  GRANT INSERT (id,phone_key,email_key,contact,pin_hash), UPDATE(pin_hash,version)
    ON public.hcs_users TO hcs_runtime;
  GRANT INSERT(actor,event,subject) ON public.hcs_audit TO hcs_runtime;
  GRANT USAGE ON SEQUENCE public.hcs_audit_id_seq TO hcs_runtime;
  GRANT INSERT(owner,details), UPDATE(details,state,reason,updated,reviewer)
    ON public.hcs_profiles TO hcs_runtime;
  GRANT INSERT(owner,method,reference,state), UPDATE(provider_id,state,link,expires)
    ON public.hcs_identity TO hcs_runtime;
  GRANT SELECT,INSERT,DELETE,UPDATE(seen) ON public.hcs_sessions TO hcs_runtime;
  GRANT SELECT,INSERT,DELETE,UPDATE(tries) ON public.hcs_challenges TO hcs_runtime;
  GRANT SELECT,INSERT,DELETE,UPDATE(counter) ON public.hcs_passkeys TO hcs_runtime;
  GRANT SELECT,INSERT,UPDATE(hits,expires) ON public.hcs_limits TO hcs_runtime;
  -- One server principal. Fastify authorizes individual customer and reviewer requests.
  FOREACH target IN ARRAY ARRAY['hcs_users','hcs_profiles','hcs_identity','hcs_sessions',
    'hcs_challenges','hcs_passkeys','hcs_limits','hcs_audit','hcs_credit_reviews'] LOOP
    EXECUTE format('CREATE POLICY hcs_server_read ON public.%I FOR SELECT TO hcs_runtime USING (true)',target);
    IF target<>'hcs_credit_reviews' THEN
      EXECUTE format('CREATE POLICY hcs_server_add ON public.%I FOR INSERT TO hcs_runtime WITH CHECK (true)',target);
    END IF;
    IF target NOT IN ('hcs_credit_reviews','hcs_audit') THEN
      EXECUTE format('CREATE POLICY hcs_server_edit ON public.%I FOR UPDATE TO hcs_runtime USING (true) WITH CHECK (true)',target);
    END IF;
    IF target IN ('hcs_sessions','hcs_challenges','hcs_passkeys') THEN
      EXECUTE format('CREATE POLICY hcs_server_remove ON public.%I FOR DELETE TO hcs_runtime USING (true)',target);
    END IF;
  END LOOP;
END
$runtime$;