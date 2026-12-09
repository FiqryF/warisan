-- Use the provider provenance stored by Auth and its signed session AMR.
CREATE FUNCTION warisan_private.session_uses(method text) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(auth.jwt()->'amr' @> jsonb_build_array(jsonb_build_object('method', method)), false)
$$;

CREATE FUNCTION warisan_private.current_session_valid(actor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT actor = auth.uid() AND EXISTS (
    SELECT 1 FROM auth.sessions s
    WHERE s.id = nullif(auth.jwt()->>'session_id', '')::uuid AND s.user_id = actor
      AND (s.not_after IS NULL OR s.not_after > statement_timestamp())
  )
$$;

CREATE FUNCTION warisan_private.google_email_verified(actor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u JOIN auth.identities i ON i.user_id = u.id
    WHERE u.id = actor AND nullif(u.email, '') IS NOT NULL
      AND u.email_confirmed_at IS NOT NULL AND i.provider = 'google'
      AND lower(i.identity_data->>'email') = lower(u.email)
      AND i.identity_data->>'email_verified' = 'true'
  )
$$;

CREATE FUNCTION warisan_private.google_registration_pending(actor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id = actor AND u.raw_app_meta_data->>'provider' = 'google'
  ) AND (
    (SELECT count(DISTINCT c.consent_type) FROM public.consent_records c
     WHERE c.user_id = actor AND c.policy_version = 'development-v1'
       AND c.revoked_at IS NULL AND c.consent_type IN ('terms_of_service', 'privacy_notice')) <> 2
    OR NOT EXISTS (
      SELECT 1 FROM public.audit_logs a WHERE a.entity_id = actor
        AND a.entity_type = 'oauth_registration' AND a.action = 'google_registration_completed'
        AND a.metadata->>'age_18_confirmed' = 'true' AND a.metadata->>'policy_version' = 'development-v1'
    )
  )
$$;

CREATE INDEX warisan_google_registration_completed_idx ON public.audit_logs (entity_id)
  WHERE entity_type = 'oauth_registration' AND action = 'google_registration_completed';

CREATE OR REPLACE FUNCTION warisan_private.active_user(actor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = actor AND p.account_status = 'active'
      AND NOT warisan_private.google_registration_pending(p.id)
      AND (
        actor IS DISTINCT FROM auth.uid()
        OR (
          (p.role <> 'admin' OR (warisan_private.session_uses('password')
            AND warisan_private.current_session_valid(p.id)))
          AND (NOT warisan_private.session_uses('oauth') OR warisan_private.google_email_verified(p.id))
        )
      )
  )
$$;

CREATE OR REPLACE FUNCTION warisan_private.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.is_active() AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  )
$$;

CREATE OR REPLACE FUNCTION warisan_private.owns_partner(actor uuid, partner uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.active_user(actor) AND EXISTS (
    SELECT 1 FROM public.partners p JOIN public.profiles a ON a.id = p.owner_id
    WHERE p.id = partner AND a.id = actor AND p.status = 'verified' AND a.role = 'partner'
  )
$$;

CREATE OR REPLACE FUNCTION warisan_private.assigned_mentor(actor uuid, program uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.active_user(actor) AND EXISTS (
    SELECT 1 FROM public.program_mentors m JOIN public.profiles a ON a.id = m.mentor_id
    WHERE m.program_id = program AND a.id = actor AND a.role = 'partner'
      AND EXISTS (SELECT 1 FROM public.partners p WHERE p.owner_id = a.id AND p.status = 'verified')
  )
$$;

CREATE FUNCTION warisan_private.guard_admin_google_identity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.provider = 'google' AND EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id AND p.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Administrator requires password sign-in' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER warisan_guard_admin_google_identity BEFORE INSERT OR UPDATE OF provider, user_id ON auth.identities
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_admin_google_identity();

-- Limited states carry no private profile data. Recovery uses a different
-- session cookie and a server-signed, session-bound grant issued by its callback.
CREATE OR REPLACE FUNCTION public.current_auth_context() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE
    WHEN p.account_status <> 'active' THEN NULL
    WHEN p.role = 'admin' AND NOT warisan_private.session_uses('password')
      THEN jsonb_build_object('state', 'password_required', 'oauth_policy_version', 1)
    WHEN warisan_private.session_uses('oauth') AND NOT warisan_private.google_email_verified(p.id)
      THEN NULL
    WHEN warisan_private.google_registration_pending(p.id)
      THEN CASE WHEN p.role = 'user' AND warisan_private.session_uses('oauth')
        THEN jsonb_build_object('state', 'consent_required', 'oauth_policy_version', 1) END
    ELSE jsonb_build_object(
      'oauth_policy_version', 1, 'id', p.id, 'full_name', p.full_name, 'avatar_path', p.avatar_path, 'bio', p.bio,
      'portfolio_visibility', p.portfolio_visibility, 'privacy_settings', p.privacy_settings,
      'role', p.role, 'account_status', p.account_status, 'partner_verified',
      p.role = 'partner' AND EXISTS (
        SELECT 1 FROM public.partners m JOIN public.partner_verifications v ON v.partner_id = m.id
        WHERE m.owner_id = p.id AND m.status = 'verified' AND v.status = 'approved'
      )
    )
  END
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id AND u.email_confirmed_at IS NOT NULL
  WHERE p.id = auth.uid() AND warisan_private.current_session_valid(p.id)
$$;

CREATE FUNCTION public.complete_google_registration(
  age_18_confirmed boolean, accept_terms boolean, accept_privacy boolean
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := auth.uid();
BEGIN
  IF age_18_confirmed IS DISTINCT FROM true OR accept_terms IS DISTINCT FROM true
     OR accept_privacy IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Required acknowledgements are missing' USING ERRCODE = '22023';
  END IF;
  IF NOT warisan_private.session_uses('oauth')
     OR NOT warisan_private.current_session_valid(actor)
     OR NOT warisan_private.google_email_verified(actor) THEN
    RAISE EXCEPTION 'Verified Google session required' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.profiles p JOIN auth.users u ON u.id = p.id
    WHERE p.id = actor AND p.role = 'user' AND p.account_status = 'active'
      AND u.raw_app_meta_data->>'provider' = 'google'
    FOR UPDATE OF p;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Eligible registration required' USING ERRCODE = '42501';
  END IF;
  IF NOT warisan_private.google_registration_pending(actor) THEN RETURN; END IF;
  INSERT INTO public.consent_records (user_id, consent_type, policy_version)
    SELECT actor, required.kind, 'development-v1'
    FROM (VALUES ('terms_of_service'), ('privacy_notice')) required(kind)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.consent_records c WHERE c.user_id = actor AND c.consent_type = required.kind
        AND c.policy_version = 'development-v1' AND c.revoked_at IS NULL
    );
  IF NOT EXISTS (
    SELECT 1 FROM public.audit_logs a WHERE a.entity_id = actor
      AND a.entity_type = 'oauth_registration' AND a.action = 'google_registration_completed'
      AND a.metadata->>'age_18_confirmed' = 'true' AND a.metadata->>'policy_version' = 'development-v1'
  ) THEN
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
      VALUES (actor, 'google_registration_completed', 'oauth_registration', actor,
        jsonb_build_object('age_18_confirmed', true, 'policy_version', 'development-v1'));
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.complete_google_registration(boolean, boolean, boolean) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.complete_google_registration(boolean, boolean, boolean) TO authenticated;

REVOKE ALL ON FUNCTION warisan_private.session_uses(text), warisan_private.current_session_valid(uuid),
  warisan_private.google_email_verified(uuid), warisan_private.google_registration_pending(uuid),
  warisan_private.guard_admin_google_identity() FROM PUBLIC, anon, authenticated, service_role;
