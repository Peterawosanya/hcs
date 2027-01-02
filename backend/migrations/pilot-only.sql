-- Owner only. Apply once on an empty disposable database after 001-004.
DO $pilot$
DECLARE item text; occupied boolean;
BEGIN
  FOREACH item IN ARRAY ARRAY['hcs_users','hcs_profiles','hcs_identity','hcs_sessions','hcs_challenges',
    'hcs_limits','hcs_passkeys','hcs_audit','hcs_credit_reviews','hcs_sandbox_checks'] LOOP
    EXECUTE format('SELECT EXISTS(SELECT FROM public.%I)',item) INTO occupied;
    IF occupied THEN RAISE EXCEPTION 'Pilot requires an empty database'; END IF;
  END LOOP;
  CREATE TABLE public.hcs_private_pilot(id uuid PRIMARY KEY DEFAULT gen_random_uuid());
  REVOKE ALL ON public.hcs_private_pilot FROM PUBLIC,anon,authenticated,service_role,hcs_runtime;
  INSERT INTO public.hcs_private_pilot DEFAULT VALUES;
  ALTER TABLE public.hcs_private_pilot ENABLE ROW LEVEL SECURITY;
  GRANT SELECT ON public.hcs_private_pilot TO hcs_runtime;
  CREATE POLICY pilot_read ON public.hcs_private_pilot FOR SELECT TO hcs_runtime USING(true);
END
$pilot$;
SELECT id FROM public.hcs_private_pilot;
