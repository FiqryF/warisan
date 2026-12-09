-- Auth updates the confirmation/invitation timestamp after inserting the user.
-- Inspect the final row inside the same transaction before recording consent.
CREATE OR REPLACE FUNCTION warisan_private.record_signup_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  identity auth.users%ROWTYPE;
BEGIN
  SELECT * INTO identity FROM auth.users WHERE id = NEW.id;
  IF NOT FOUND OR identity.invited_at IS NOT NULL OR identity.email_confirmed_at IS NOT NULL
     OR (session_user <> 'supabase_auth_admin' AND current_setting('role', true) <> 'supabase_auth_admin'
         AND identity.raw_user_meta_data -> 'signup_consent' IS NULL) THEN RETURN NULL; END IF;
  IF identity.raw_user_meta_data -> 'signup_consent' IS DISTINCT FROM 'true'::jsonb
     OR identity.raw_user_meta_data ->> 'signup_policy' IS DISTINCT FROM 'development-v1'
     OR identity.raw_user_meta_data -> 'age_18_confirmed' IS DISTINCT FROM 'true'::jsonb THEN
    RAISE EXCEPTION 'Signup consent is required' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.consent_records (user_id, consent_type, policy_version)
    VALUES (identity.id, 'terms_of_service', 'development-v1'), (identity.id, 'privacy_notice', 'development-v1');
  RETURN NULL;
END $$;

DROP TRIGGER warisan_record_signup_consent ON auth.users;
CREATE CONSTRAINT TRIGGER warisan_record_signup_consent AFTER INSERT ON auth.users
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION warisan_private.record_signup_consent();
