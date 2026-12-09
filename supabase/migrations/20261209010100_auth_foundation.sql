-- Phase 7.3 shares the existing account, consent, and audit tables.
CREATE FUNCTION warisan_private.record_signup_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  -- Trusted Auth Admin operations can create confirmed/invited identities.
  -- Public signup cannot supply either managed timestamp.
  -- Direct database maintenance is separate from public Auth registration.
  IF NEW.invited_at IS NOT NULL OR NEW.email_confirmed_at IS NOT NULL
     OR (session_user <> 'supabase_auth_admin' AND current_setting('role', true) <> 'supabase_auth_admin'
         AND NEW.raw_user_meta_data -> 'signup_consent' IS NULL) THEN RETURN NEW; END IF;
  IF NEW.raw_user_meta_data -> 'signup_consent' IS DISTINCT FROM 'true'::jsonb
     OR NEW.raw_user_meta_data ->> 'signup_policy' IS DISTINCT FROM 'development-v1'
     OR NEW.raw_user_meta_data -> 'age_18_confirmed' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION 'Signup consent is required' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.consent_records (user_id, consent_type, policy_version)
    VALUES (NEW.id, 'terms_of_service', 'development-v1'), (NEW.id, 'privacy_notice', 'development-v1');
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION warisan_private.record_signup_consent() FROM PUBLIC, anon, authenticated, service_role;
-- PostgreSQL runs triggers of the same kind in name order, after profile provisioning.
CREATE TRIGGER warisan_record_signup_consent AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION warisan_private.record_signup_consent();

CREATE FUNCTION public.current_auth_context() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'id', p.id, 'full_name', p.full_name, 'avatar_path', p.avatar_path, 'bio', p.bio,
    'portfolio_visibility', p.portfolio_visibility, 'privacy_settings', p.privacy_settings,
    'role', p.role, 'account_status', p.account_status, 'partner_verified',
    p.role = 'partner' AND EXISTS (
      SELECT 1 FROM public.partners m JOIN public.partner_verifications v ON v.partner_id = m.id
      WHERE m.owner_id = p.id AND m.status = 'verified' AND v.status = 'approved'
    )
  )
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id AND u.email_confirmed_at IS NOT NULL
  JOIN auth.sessions s ON s.user_id = p.id AND s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
    AND (s.not_after IS NULL OR s.not_after > statement_timestamp())
  WHERE p.id = auth.uid()
$$;
REVOKE ALL ON FUNCTION public.current_auth_context() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_auth_context() TO authenticated;

CREATE INDEX warisan_auth_limit_identity_idx
  ON public.audit_logs (action, (metadata ->> 'identity_key'), created_at DESC)
  WHERE entity_type = 'auth_rate_limit';
CREATE INDEX warisan_auth_limit_ip_idx
  ON public.audit_logs (action, (metadata ->> 'ip_key'), created_at DESC)
  WHERE entity_type = 'auth_rate_limit';

CREATE FUNCTION public.reserve_auth_attempt(operation text, identity_key text, ip_key text) RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  threshold integer := CASE WHEN operation = 'login' THEN 5 ELSE 3 END;
  window_start timestamptz;
BEGIN
  IF operation IS NULL OR operation NOT IN ('login','register','recover','resend') OR
     identity_key IS NULL OR identity_key !~ '^[a-f0-9]{64}$' OR ip_key IS NULL OR ip_key !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid limiter argument' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('warisan:auth:ip:' || operation || ':' || ip_key, 0));
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('warisan:auth:identity:' || operation || ':' || identity_key, 0));
  window_start := clock_timestamp() - CASE WHEN operation = 'login' THEN interval '1 minute' ELSE interval '5 minutes' END;
  IF (SELECT count(*) FROM public.audit_logs a WHERE a.entity_type = 'auth_rate_limit' AND a.action = operation
      AND a.created_at > window_start AND a.metadata ->> 'identity_key' = reserve_auth_attempt.identity_key) >= threshold
     OR (SELECT count(*) FROM public.audit_logs a WHERE a.entity_type = 'auth_rate_limit' AND a.action = operation
      AND a.created_at > window_start AND a.metadata ->> 'ip_key' = reserve_auth_attempt.ip_key) >= threshold THEN
    RETURN false;
  END IF;
  INSERT INTO public.audit_logs (action, entity_type, metadata)
    VALUES (operation, 'auth_rate_limit', jsonb_build_object('identity_key', identity_key, 'ip_key', ip_key));
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.reserve_auth_attempt(text, text, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reserve_auth_attempt(text, text, text) TO service_role;
