-- Apply only after pilot-only.sql on a NEW empty sandbox DB. Never upgrade the running synthetic DB.
DO $functional$
BEGIN
  IF EXISTS(SELECT FROM public.hcs_users) OR EXISTS(SELECT FROM public.hcs_identity)
    OR EXISTS(SELECT FROM public.hcs_audit) THEN
    RAISE EXCEPTION 'Functional pilot requires a fresh database';
  END IF;
  ALTER TABLE public.hcs_private_pilot RENAME TO hcs_functional_pilot;
  UPDATE public.hcs_functional_pilot SET id=gen_random_uuid();
END
$functional$;
SELECT id FROM public.hcs_functional_pilot;
