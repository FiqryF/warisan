CREATE SCHEMA warisan_private;
REVOKE ALL ON SCHEMA warisan_private FROM PUBLIC;
GRANT USAGE ON SCHEMA warisan_private TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA warisan_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION warisan_private.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := statement_timestamp();
  RETURN NEW;
END $$;

DO $$
DECLARE rel record;
BEGIN
  FOR rel IN SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'updated_at'
    AND table_name IN ('profiles','partners','partner_verifications','culture_categories',
      'cultures','culture_locations','culture_media','culture_sources','regeneration_needs',
      'courses','lessons','quizzes','learning_progress','programs','program_sessions',
      'program_applications','bookings','program_milestones','milestone_progress',
      'skill_evaluations','portfolio_items','skills','skill_validations','transactions',
      'reviews','knowledge_sources')
  LOOP
    EXECUTE format('CREATE TRIGGER touch_updated_at BEFORE UPDATE ON public.%I
      FOR EACH ROW EXECUTE FUNCTION warisan_private.touch_updated_at()', rel.table_name);
  END LOOP;
END $$;

CREATE FUNCTION warisan_private.provision_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, left(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''), 'Pengguna WARISAN'), 150));
  RETURN NEW;
END $$;
CREATE TRIGGER warisan_provision_profile AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION warisan_private.provision_profile();

CREATE FUNCTION warisan_private.active_user(actor uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = actor AND account_status = 'active')
$$;
CREATE FUNCTION warisan_private.is_active() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.active_user(auth.uid())
$$;
CREATE FUNCTION warisan_private.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND account_status = 'active' AND role = 'admin')
$$;
CREATE FUNCTION warisan_private.owns_partner(actor uuid, partner uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.partners p JOIN public.profiles a ON a.id = p.owner_id
    WHERE p.id = partner AND a.id = actor AND p.status = 'verified'
      AND a.role = 'partner' AND a.account_status = 'active'
  )
$$;
CREATE FUNCTION warisan_private.my_verified_partner(partner uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.owns_partner(auth.uid(), partner)
$$;
CREATE FUNCTION warisan_private.owns_program(actor uuid, program uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.programs p WHERE p.id = program AND warisan_private.owns_partner(actor, p.partner_id)
  )
$$;
CREATE FUNCTION warisan_private.my_program(program uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.owns_program(auth.uid(), program)
$$;
CREATE FUNCTION warisan_private.assigned_mentor(actor uuid, program uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.program_mentors m JOIN public.profiles a ON a.id = m.mentor_id
    WHERE m.program_id = program AND a.id = actor AND a.role = 'partner' AND a.account_status = 'active'
      AND EXISTS (SELECT 1 FROM public.partners p WHERE p.owner_id = a.id AND p.status = 'verified')
  )
$$;
CREATE FUNCTION warisan_private.my_mentoring(program uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.assigned_mentor(auth.uid(), program)
$$;
CREATE FUNCTION warisan_private.can_read_application(application uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.is_active() AND EXISTS (
    SELECT 1 FROM public.program_applications a WHERE a.id = application AND
      (a.user_id = auth.uid() OR warisan_private.my_program(a.program_id) OR warisan_private.my_mentoring(a.program_id))
  )
$$;
CREATE FUNCTION warisan_private.my_mentored_application(application uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.program_applications a WHERE a.id = application AND a.user_id <> auth.uid()
      AND a.status IN ('accepted','in_progress','completed') AND warisan_private.my_mentoring(a.program_id)
  )
$$;
CREATE FUNCTION warisan_private.owns_booking_program(actor uuid, booking uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b JOIN public.program_sessions s ON s.id = b.session_id
    WHERE b.id = booking AND warisan_private.owns_program(actor, s.program_id)
  )
$$;
CREATE FUNCTION warisan_private.can_read_booking(booking uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.is_active() AND EXISTS (
    SELECT 1 FROM public.bookings b WHERE b.id = booking AND
      (b.user_id = auth.uid() OR warisan_private.owns_booking_program(auth.uid(), b.id))
  )
$$;
CREATE FUNCTION warisan_private.my_completed_booking(booking uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.is_active() AND EXISTS (
    SELECT 1 FROM public.bookings b WHERE b.id = booking AND b.user_id = auth.uid() AND b.status = 'completed'
  )
$$;
CREATE FUNCTION warisan_private.my_evaluation(evaluation uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.skill_evaluations e WHERE e.id = evaluation
    AND e.mentor_id = auth.uid() AND warisan_private.my_mentored_application(e.application_id))
$$;

CREATE FUNCTION warisan_private.guard_profiles() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND (NEW.role, NEW.account_status) IS DISTINCT FROM (OLD.role, OLD.account_status) THEN
    RAISE EXCEPTION 'Account controls are server managed' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_profiles BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_profiles();

CREATE FUNCTION warisan_private.guard_publication() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'Content must start in draft' USING ERRCODE = '23514'; END IF;
  ELSIF OLD.status <> NEW.status AND NOT (
    (OLD.status = 'draft' AND NEW.status = 'pending_review') OR
    (OLD.status = 'pending_review' AND NEW.status IN ('published','rejected')) OR
    (OLD.status = 'rejected' AND NEW.status = 'draft') OR
    (OLD.status = 'published' AND NEW.status = 'archived')
  ) THEN
    RAISE EXCEPTION 'Invalid publication transition' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'programs' AND TG_OP = 'UPDATE' AND current_user = 'authenticated'
    AND NOT warisan_private.is_admin() THEN
    IF (NEW.status <> OLD.status AND NEW.status NOT IN ('draft','pending_review')) OR
      (OLD.status IN ('pending_review','published','archived') AND
        (NEW.title, NEW.description, NEW.capacity) IS DISTINCT FROM (OLD.title, OLD.description, OLD.capacity)) THEN
      RAISE EXCEPTION 'Publication and moderated program content require admin review' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DO $$
DECLARE rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['cultures','culture_locations','culture_media','regeneration_needs',
    'courses','lessons','quizzes','programs','knowledge_sources']
  LOOP
    EXECUTE format('CREATE TRIGGER guard_publication BEFORE INSERT OR UPDATE OF status ON public.%I
      FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_publication()', rel);
  END LOOP;
END $$;

CREATE FUNCTION warisan_private.guard_evidence() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE verified boolean;
BEGIN
  IF NEW.source_id IS NOT NULL THEN
    SELECT verification_status = 'verified' INTO verified FROM public.culture_sources
      WHERE id = NEW.source_id AND culture_id = NEW.culture_id FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Evidence must belong to the same culture' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.status = 'published' AND NOT coalesce(verified, false) THEN
    RAISE EXCEPTION 'Publishing requires verified evidence' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'regeneration_needs' THEN
    IF NEW.location_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.culture_locations WHERE id = NEW.location_id AND culture_id = NEW.culture_id FOR SHARE
    ) THEN
      RAISE EXCEPTION 'Assessment location must belong to the same culture' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'published' AND NOT EXISTS (
      SELECT 1 FROM public.profiles WHERE id = NEW.reviewed_by AND role = 'admin' AND account_status = 'active'
    ) THEN
      RAISE EXCEPTION 'Publishing an assessment requires an eligible reviewer' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_evidence BEFORE INSERT OR UPDATE ON public.culture_locations
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_evidence();
CREATE TRIGGER guard_evidence BEFORE INSERT OR UPDATE ON public.regeneration_needs
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_evidence();
CREATE FUNCTION warisan_private.guard_evidence_parent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_TABLE_NAME = 'culture_sources' THEN
    IF (NEW.culture_id <> OLD.culture_id OR (OLD.verification_status = 'verified' AND NEW.verification_status <> 'verified'))
       AND (EXISTS (SELECT 1 FROM public.culture_locations WHERE source_id = OLD.id AND (status = 'published' OR NEW.culture_id <> OLD.culture_id))
         OR EXISTS (SELECT 1 FROM public.regeneration_needs WHERE source_id = OLD.id AND (status = 'published' OR NEW.culture_id <> OLD.culture_id))) THEN
      RAISE EXCEPTION 'Archive dependent evidence before revocation; linked sources cannot change culture' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.culture_id <> OLD.culture_id AND EXISTS (
    SELECT 1 FROM public.regeneration_needs WHERE location_id = OLD.id
  ) THEN
    RAISE EXCEPTION 'Linked assessment location cannot change culture' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_evidence_parent BEFORE UPDATE OF culture_id, verification_status ON public.culture_sources
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_evidence_parent();
CREATE TRIGGER guard_evidence_parent BEFORE UPDATE OF culture_id ON public.culture_locations
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_evidence_parent();

CREATE FUNCTION warisan_private.guard_quiz() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_TABLE_NAME = 'quiz_attempts' THEN
    IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'Historical attempts are immutable' USING ERRCODE = '23514'; END IF;
    SELECT q.version, q.questions INTO NEW.quiz_version, NEW.quiz_snapshot
      FROM public.quizzes q
      WHERE q.id = NEW.quiz_id AND q.status = 'published' AND q.version = NEW.quiz_version FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Expected published quiz version' USING ERRCODE = '23514'; END IF;
  ELSIF (NEW.questions, NEW.passing_score, NEW.version, NEW.lesson_id)
      IS DISTINCT FROM (OLD.questions, OLD.passing_score, OLD.version, OLD.lesson_id) AND OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'Used quiz definitions require a new version' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_quiz_version BEFORE UPDATE ON public.quizzes
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_quiz();
CREATE TRIGGER guard_quiz_attempt BEFORE INSERT OR UPDATE ON public.quiz_attempts
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_quiz();

CREATE FUNCTION warisan_private.guard_application() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE p public.programs%ROWTYPE;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'submitted' OR NOT warisan_private.active_user(NEW.user_id) THEN
      RAISE EXCEPTION 'Application must start submitted for an active participant' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF (NEW.id, NEW.program_id, NEW.user_id) IS DISTINCT FROM (OLD.id, OLD.program_id, OLD.user_id)
      OR (OLD.status <> NEW.status AND NOT (
        (OLD.status = 'submitted' AND NEW.status IN ('under_review','withdrawn')) OR
        (OLD.status = 'under_review' AND NEW.status IN ('accepted','rejected','withdrawn')) OR
        (OLD.status = 'accepted' AND NEW.status IN ('in_progress','withdrawn')) OR
        (OLD.status = 'in_progress' AND NEW.status IN ('completed','withdrawn'))
      )) THEN
        RAISE EXCEPTION 'Invalid application change' USING ERRCODE = '23514';
    END IF;
  END IF;
  SELECT * INTO p FROM public.programs WHERE id = NEW.program_id FOR UPDATE;
  IF NOT FOUND OR p.type <> 'regeneration' OR (TG_OP = 'INSERT' AND p.status <> 'published') THEN
    RAISE EXCEPTION 'Applications require an eligible regeneration program' USING ERRCODE = '23514';
  END IF;
  IF NEW.status IN ('accepted','in_progress','completed') AND p.capacity IS NOT NULL AND (
    SELECT count(*) FROM public.program_applications a WHERE a.program_id = p.id AND a.id <> NEW.id
      AND a.status IN ('accepted','in_progress','completed')
  ) >= p.capacity THEN
    RAISE EXCEPTION 'Program capacity exceeded' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_application BEFORE INSERT OR UPDATE ON public.program_applications
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_application();

CREATE FUNCTION warisan_private.guard_program() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF (NEW.type, NEW.culture_id, NEW.partner_id) IS DISTINCT FROM (OLD.type, OLD.culture_id, OLD.partner_id)
    AND (EXISTS (SELECT 1 FROM public.program_applications WHERE program_id = OLD.id)
      OR EXISTS (SELECT 1 FROM public.program_sessions WHERE program_id = OLD.id)) THEN
    RAISE EXCEPTION 'An established program cannot change identity' USING ERRCODE = '23514';
  END IF;
  IF NEW.capacity IS NOT NULL AND (SELECT count(*) FROM public.program_applications
    WHERE program_id = OLD.id AND status IN ('accepted','in_progress','completed')) > NEW.capacity THEN
    RAISE EXCEPTION 'Capacity is below the accepted enrollment' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_program BEFORE UPDATE OF type, culture_id, partner_id, capacity ON public.programs
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_program();

CREATE FUNCTION warisan_private.booking_seats(session uuid, excluded uuid) RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(sum(b.quantity), 0) FROM public.bookings b
  WHERE b.session_id = session AND b.id IS DISTINCT FROM excluded AND (
    b.status IN ('confirmed','completed','no_show')
    OR (b.status IN ('pending','awaiting_payment') AND b.expires_at > clock_timestamp())
  )
$$;
CREATE FUNCTION warisan_private.guard_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF (NEW.program_id <> OLD.program_id AND EXISTS (SELECT 1 FROM public.bookings WHERE session_id = OLD.id))
     OR NEW.capacity < warisan_private.booking_seats(OLD.id, NULL) THEN
    RAISE EXCEPTION 'Session change conflicts with reservations' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_session BEFORE UPDATE OF program_id, capacity ON public.program_sessions
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_session();

CREATE FUNCTION warisan_private.guard_booking() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  s public.program_sessions%ROWTYPE;
  p public.programs%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.id, NEW.session_id, NEW.user_id, NEW.quantity, NEW.unit_price, NEW.total_price, NEW.idempotency_key, NEW.expires_at)
      IS DISTINCT FROM (OLD.id, OLD.session_id, OLD.user_id, OLD.quantity, OLD.unit_price, OLD.total_price, OLD.idempotency_key, OLD.expires_at)
      OR (OLD.status <> NEW.status AND NOT (
        (OLD.status = 'pending' AND NEW.status IN ('awaiting_payment','confirmed','expired','cancelled')) OR
        (OLD.status = 'awaiting_payment' AND NEW.status IN ('confirmed','expired','cancelled')) OR
        (OLD.status = 'confirmed' AND NEW.status IN ('completed','cancelled','no_show'))
      )) THEN RAISE EXCEPTION 'Invalid booking change' USING ERRCODE = '23514'; END IF;
  END IF;
  SELECT * INTO s FROM public.program_sessions WHERE id = NEW.session_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown session' USING ERRCODE = '23503'; END IF;
  SELECT * INTO p FROM public.programs WHERE id = s.program_id FOR SHARE;
  IF p.type <> 'experience' THEN
    RAISE EXCEPTION 'Booking requires an experience' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'INSERT' AND (NOT warisan_private.active_user(NEW.user_id) OR p.status <> 'published'
     OR s.starts_at <= clock_timestamp() OR NEW.unit_price <> s.price
     OR (s.price = 0 AND NEW.status <> 'confirmed')
     OR (s.price > 0 AND (NEW.status NOT IN ('pending','awaiting_payment')
       OR NEW.expires_at IS NULL OR NEW.expires_at <= clock_timestamp() OR NEW.expires_at > s.starts_at))) THEN
    RAISE EXCEPTION 'Invalid booking price, actor, state or hold' USING ERRCODE = '23514';
  END IF;
  IF NEW.status IN ('pending','awaiting_payment','confirmed') AND (
    TG_OP = 'INSERT' OR NEW.status <> OLD.status
  ) THEN
    IF NEW.expires_at IS NOT NULL AND NEW.expires_at <= clock_timestamp() THEN
      RAISE EXCEPTION 'Booking hold expired' USING ERRCODE = '23514';
    END IF;
    IF warisan_private.booking_seats(s.id, NEW.id) + NEW.quantity > s.capacity THEN
      RAISE EXCEPTION 'Booking capacity exceeded' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'confirmed' AND NEW.total_price > 0 AND NOT EXISTS (
      SELECT 1 FROM public.transactions t WHERE t.booking_id = NEW.id AND t.status = 'confirmed'
    ) THEN
      RAISE EXCEPTION 'Paid booking requires a verified payment' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_booking BEFORE INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_booking();

CREATE FUNCTION warisan_private.reserve_booking(actor uuid, session uuid, seats integer, retry_key text, hold_until timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE existing public.bookings%ROWTYPE; price bigint; result uuid;
BEGIN
  IF NOT warisan_private.active_user(actor) OR seats IS NULL OR seats <= 0 OR nullif(btrim(retry_key),'') IS NULL THEN
    RAISE EXCEPTION 'Invalid booking actor or request' USING ERRCODE = '23514';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('warisan:booking:' || actor || ':' || retry_key, 0));
  SELECT * INTO existing FROM public.bookings WHERE user_id = actor AND idempotency_key = retry_key;
  IF FOUND THEN
    IF (existing.session_id, existing.quantity) IS DISTINCT FROM (session, seats) THEN
      RAISE EXCEPTION 'Booking idempotency payload conflict' USING ERRCODE = '23505';
    END IF;
    RETURN existing.id;
  END IF;
  SELECT s.price INTO price FROM public.program_sessions s WHERE s.id = session FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown session' USING ERRCODE = '23503'; END IF;
  INSERT INTO public.bookings (session_id, user_id, quantity, unit_price, total_price, status, expires_at, idempotency_key)
  VALUES (session, actor, seats, price, price * seats,
    CASE WHEN price = 0 THEN 'confirmed' ELSE 'awaiting_payment' END,
    CASE WHEN price = 0 THEN NULL ELSE hold_until END, retry_key) RETURNING id INTO result;
  RETURN result;
END $$;

CREATE FUNCTION warisan_private.expire_bookings(batch_size integer DEFAULT 100) RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  WITH due AS (
    SELECT id FROM public.bookings WHERE status IN ('pending','awaiting_payment') AND expires_at <= clock_timestamp()
    ORDER BY expires_at, id LIMIT least(greatest(batch_size, 1), 1000) FOR UPDATE SKIP LOCKED
  ), expired AS (
    UPDATE public.bookings b SET status = 'expired' FROM due WHERE b.id = due.id RETURNING b.id
  ) SELECT count(*) FROM expired
$$;

CREATE FUNCTION warisan_private.guard_payment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE b public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = NEW.booking_id FOR UPDATE;
  IF NOT FOUND OR NEW.amount <> b.total_price OR b.total_price <= 0 THEN
    RAISE EXCEPTION 'Amount must match the paid booking' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('pending','under_review') OR NEW.paid_at IS NOT NULL
      OR b.status <> 'awaiting_payment' OR b.expires_at <= clock_timestamp() THEN
      RAISE EXCEPTION 'Invalid payment submission' USING ERRCODE = '23514';
    END IF;
  ELSIF (NEW.id, NEW.booking_id, NEW.amount, NEW.payment_method, NEW.idempotency_key)
      IS DISTINCT FROM (OLD.id, OLD.booking_id, OLD.amount, OLD.payment_method, OLD.idempotency_key)
    OR (OLD.status <> NEW.status AND NOT (
      (OLD.status = 'pending' AND NEW.status = 'under_review') OR
      (OLD.status = 'under_review' AND NEW.status IN ('confirmed','rejected')) OR
      (OLD.status = 'rejected' AND NEW.status = 'under_review') OR
      (OLD.status = 'confirmed' AND NEW.status = 'refund_pending') OR
      (OLD.status = 'refund_pending' AND NEW.status = 'refunded')
    )) OR ((OLD.status IN ('confirmed','refund_pending','refunded'))
         AND (NEW.reference, NEW.proof_path, NEW.paid_at) IS DISTINCT FROM (OLD.reference, OLD.proof_path, OLD.paid_at)) THEN
      RAISE EXCEPTION 'Invalid payment change' USING ERRCODE = '23514';
  END IF;
  IF NEW.status = 'under_review' AND nullif(btrim(NEW.proof_path),'') IS NULL THEN
    RAISE EXCEPTION 'Payment review requires evidence' USING ERRCODE = '23514';
  END IF;
  IF NEW.status = 'confirmed' AND (b.status <> 'awaiting_payment' OR b.expires_at <= clock_timestamp()) THEN
    RAISE EXCEPTION 'Payment requires an active booking hold' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_payment BEFORE INSERT OR UPDATE ON public.transactions
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_payment();

CREATE FUNCTION warisan_private.submit_payment(actor uuid, booking uuid, method text, evidence_path text, retry_key text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE b public.bookings%ROWTYPE; t public.transactions%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = booking FOR UPDATE;
  IF NOT FOUND OR b.user_id IS DISTINCT FROM actor OR NOT warisan_private.active_user(actor) THEN
    RAISE EXCEPTION 'Payment submission requires the booking owner' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO t FROM public.transactions WHERE booking_id = booking AND idempotency_key = retry_key;
  IF FOUND THEN
    IF (t.payment_method, t.proof_path) IS DISTINCT FROM (method, evidence_path) THEN
      RAISE EXCEPTION 'Payment idempotency payload conflict' USING ERRCODE = '23505';
    END IF;
    RETURN t.id;
  END IF;
  INSERT INTO public.transactions (booking_id, amount, payment_method, proof_path, status, idempotency_key)
    VALUES (booking, b.total_price, method, evidence_path, 'under_review', retry_key) RETURNING * INTO t;
  RETURN t.id;
END $$;

CREATE FUNCTION warisan_private.confirm_payment(actor uuid, payment uuid, received_amount bigint, receipt_reference text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  t public.transactions%ROWTYPE;
  b public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = (SELECT booking_id FROM public.transactions WHERE id = payment) FOR UPDATE;
  IF NOT FOUND OR b.user_id = actor OR NOT warisan_private.owns_booking_program(actor, b.id) THEN
    RAISE EXCEPTION 'Payment verification requires the owning verified partner' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO t FROM public.transactions WHERE id = payment FOR UPDATE;
  IF nullif(btrim(receipt_reference), '') IS NULL OR received_amount IS DISTINCT FROM t.amount THEN
    RAISE EXCEPTION 'Verified receipt must match the amount' USING ERRCODE = '23514';
  END IF;
  IF t.status = 'confirmed' AND t.reference = btrim(receipt_reference) THEN RETURN; END IF;
  IF t.status <> 'under_review' THEN
    RAISE EXCEPTION 'Only a pending review can confirm receipt' USING ERRCODE = '23514';
  END IF;
  UPDATE public.transactions SET status = 'confirmed', reference = btrim(receipt_reference), paid_at = clock_timestamp() WHERE id = payment;
  UPDATE public.bookings SET status = 'confirmed' WHERE id = b.id;
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    VALUES (actor, 'payment_confirmed', 'transaction', payment, jsonb_build_object('amount', received_amount));
END $$;

CREATE FUNCTION warisan_private.guard_mentoring() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE application_program uuid; participant uuid; state text; candidate_culture uuid; skill_culture uuid;
BEGIN
  IF TG_TABLE_NAME = 'program_mentors' THEN
    IF NOT EXISTS (SELECT 1 FROM public.programs WHERE id = NEW.program_id AND type = 'regeneration' FOR SHARE)
      OR NOT EXISTS (SELECT 1 FROM public.profiles a JOIN public.partners p ON p.owner_id = a.id
        WHERE a.id = NEW.mentor_id AND a.account_status = 'active' AND a.role = 'partner' AND p.status = 'verified') THEN
      RAISE EXCEPTION 'Assignment requires an eligible mentor and regeneration program' USING ERRCODE = '23514';
    END IF;
  ELSIF TG_TABLE_NAME = 'milestone_progress' THEN
    IF NOT EXISTS (SELECT 1 FROM public.program_milestones m JOIN public.program_applications a
      ON a.program_id = m.program_id WHERE m.id = NEW.milestone_id AND a.id = NEW.application_id
      AND a.status IN ('accepted','in_progress','completed') FOR SHARE OF m,a) THEN
      RAISE EXCEPTION 'Milestone requires an eligible application in the same program' USING ERRCODE = '23514';
    END IF;
  ELSIF TG_TABLE_NAME = 'skill_evaluations' THEN
    SELECT a.program_id, a.user_id, a.status INTO application_program, participant, state
      FROM public.program_applications a WHERE a.id = NEW.application_id FOR SHARE;
    IF NOT FOUND OR state NOT IN ('accepted','in_progress','completed') OR participant = NEW.mentor_id
      OR NOT warisan_private.assigned_mentor(NEW.mentor_id, application_program) THEN
      RAISE EXCEPTION 'Evaluation requires an assigned mentor other than the participant' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'UPDATE' AND (NEW.application_id, NEW.mentor_id, NEW.result) IS DISTINCT FROM
      (OLD.application_id, OLD.mentor_id, OLD.result) AND EXISTS (
        SELECT 1 FROM public.skill_validations WHERE evaluation_id = OLD.id
      ) THEN RAISE EXCEPTION 'An evaluation with validation history is immutable' USING ERRCODE = '23514'; END IF;
  ELSE
    SELECT p.culture_id, a.program_id, a.user_id, e.result INTO candidate_culture, application_program, participant, state
      FROM public.skill_evaluations e JOIN public.program_applications a ON a.id = e.application_id
      JOIN public.programs p ON p.id = a.program_id WHERE e.id = NEW.evaluation_id
        AND a.status IN ('accepted','in_progress','completed') AND e.mentor_id <> a.user_id
        AND warisan_private.assigned_mentor(e.mentor_id, a.program_id) FOR SHARE OF e,a,p;
    SELECT culture_id INTO skill_culture FROM public.skills WHERE id = NEW.skill_id FOR SHARE;
    IF candidate_culture IS NULL OR skill_culture IS DISTINCT FROM candidate_culture OR state <> 'competent' THEN
      RAISE EXCEPTION 'Validation requires a competent mentor evaluation in the same culture' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'UPDATE' AND ((NEW.evaluation_id, NEW.skill_id) IS DISTINCT FROM (OLD.evaluation_id, OLD.skill_id)
       OR (OLD.status = 'revoked' AND NEW.status <> OLD.status)) THEN
      RAISE EXCEPTION 'Invalid change to recorded skill validation' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_mentoring BEFORE INSERT OR UPDATE ON public.program_mentors
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_mentoring();
CREATE TRIGGER guard_mentoring BEFORE INSERT OR UPDATE ON public.milestone_progress
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_mentoring();
CREATE TRIGGER guard_mentoring BEFORE INSERT OR UPDATE ON public.skill_evaluations
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_mentoring();
CREATE TRIGGER guard_mentoring BEFORE INSERT OR UPDATE ON public.skill_validations
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_mentoring();

CREATE FUNCTION warisan_private.guard_history_parent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_TABLE_NAME = 'program_milestones' THEN
    IF NEW.program_id <> OLD.program_id AND EXISTS (SELECT 1 FROM public.milestone_progress WHERE milestone_id = OLD.id) THEN
      RAISE EXCEPTION 'An evaluated milestone cannot change program' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.culture_id <> OLD.culture_id AND EXISTS (SELECT 1 FROM public.skill_validations WHERE skill_id = OLD.id) THEN
    RAISE EXCEPTION 'A validated skill cannot change culture' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_history_parent BEFORE UPDATE OF program_id ON public.program_milestones
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_history_parent();
CREATE TRIGGER guard_history_parent BEFORE UPDATE OF culture_id ON public.skills
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_history_parent();

CREATE FUNCTION warisan_private.guard_review() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.bookings WHERE id = NEW.booking_id AND status = 'completed') THEN
    RAISE EXCEPTION 'Review requires a completed booking' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_review BEFORE INSERT OR UPDATE OF booking_id ON public.reviews
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_review();

CREATE FUNCTION warisan_private.guard_audit() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND pg_catalog.pg_trigger_depth() > 1 AND OLD.actor_id IS NOT NULL
    AND NEW.actor_id IS NULL AND (to_jsonb(NEW) - 'actor_id') = (to_jsonb(OLD) - 'actor_id') THEN
    RETURN NEW; -- The approved FK anonymizes the actor without changing the event.
  END IF;
  RAISE EXCEPTION 'Audit events are append-only' USING ERRCODE = '42501';
END $$;
CREATE TRIGGER guard_audit BEFORE UPDATE OR DELETE ON public.audit_logs
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_audit();

CREATE FUNCTION warisan_private.guard_knowledge() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status = 'published' AND (NEW.access_level <> 'public' OR NEW.verification_status <> 'verified'
    OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.reviewed_by AND role = 'admin' AND account_status = 'active')
    OR coalesce(NEW.rights_metadata -> 'ai_allowed', 'false'::jsonb) <> 'true'::jsonb) THEN
    RAISE EXCEPTION 'Published AI source requires public access, verified rights and an eligible reviewer' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_knowledge BEFORE INSERT OR UPDATE ON public.knowledge_sources
FOR EACH ROW EXECUTE FUNCTION warisan_private.guard_knowledge();

CREATE FUNCTION warisan_private.start_ai_request(actor uuid, request uuid, provider_name text, model text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE existing public.ai_request_logs%ROWTYPE;
BEGIN
  IF NOT warisan_private.active_user(actor) THEN RAISE EXCEPTION 'Active account required' USING ERRCODE = '42501'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('warisan:ai:' || actor, 0));
  SELECT * INTO existing FROM public.ai_request_logs WHERE request_id = request;
  IF FOUND THEN
    IF (existing.user_id, existing.provider, existing.model_name) IS DISTINCT FROM (actor, provider_name, model) THEN
      RAISE EXCEPTION 'AI request conflict' USING ERRCODE = '23505';
    END IF;
    RETURN existing.id;
  END IF;
  IF (SELECT count(*) FROM public.ai_request_logs WHERE user_id = actor AND status <> 'rate_limited'
      AND created_at >= clock_timestamp() - interval '1 minute') >= 5 OR
     (SELECT count(*) FROM public.ai_request_logs WHERE user_id = actor AND status <> 'rate_limited'
      AND created_at >= date_trunc('day', clock_timestamp(), 'UTC')) >= 30 OR
     EXISTS (SELECT 1 FROM public.ai_request_logs WHERE user_id = actor AND status = 'processing'
      AND created_at >= clock_timestamp() - interval '30 seconds') THEN
    RAISE EXCEPTION 'AI quota or concurrency limit exceeded' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.ai_request_logs (user_id, request_id, provider, model_name, status)
    VALUES (actor, request, provider_name, model, 'processing') RETURNING * INTO existing;
  RETURN existing.id;
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA warisan_private FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION warisan_private.reserve_booking(uuid,uuid,integer,text,timestamptz),
  warisan_private.expire_bookings(integer), warisan_private.submit_payment(uuid,uuid,text,text,text),
  warisan_private.confirm_payment(uuid,uuid,bigint,text), warisan_private.start_ai_request(uuid,uuid,text,text)
TO service_role;

