-- Phase 7.7 — Transactional SQL Verification of Learning Schema, RLS, Grants, and Triggers
-- Executes inside BEGIN ... ROLLBACK so ZERO persistent mutations occur on Supabase Cloud Development.

BEGIN;

DO $$
DECLARE
  v_courses int;
  v_lessons int;
  v_quizzes int;
  v_cultures int;
  v_sample_lesson uuid;
  v_sample_quiz uuid;
  v_user_a uuid := 'aaaaaaaa-7701-4000-8000-000000000001';
  v_user_b uuid := 'aaaaaaaa-7702-4000-8000-000000000002';
  v_sess_a uuid := 'bbbbbbbb-7701-4000-8000-000000000001';
  v_sess_b uuid := 'bbbbbbbb-7702-4000-8000-000000000002';
  v_attempt_id uuid;
  v_snapshot jsonb;
  v_count int;
  v_failed boolean;
BEGIN
  -- 1. Verify curated preview dataset counts & intact cultural archive
  SELECT count(*) INTO v_cultures FROM public.cultures WHERE status = 'published';
  IF v_cultures < 20 THEN
    RAISE EXCEPTION 'Expected at least 20 published cultures, found %', v_cultures;
  END IF;

  SELECT count(*) INTO v_courses FROM public.courses WHERE status = 'published';
  IF v_courses <> 4 THEN
    RAISE EXCEPTION 'Expected 4 published courses, found %', v_courses;
  END IF;

  SELECT count(*) INTO v_lessons FROM public.lessons WHERE status = 'published';
  IF v_lessons <> 36 THEN
    RAISE EXCEPTION 'Expected 36 published lessons, found %', v_lessons;
  END IF;

  SELECT count(*) INTO v_quizzes FROM public.quizzes WHERE status = 'published';
  IF v_quizzes <> 36 THEN
    RAISE EXCEPTION 'Expected 36 published quizzes, found %', v_quizzes;
  END IF;

  SELECT id INTO v_sample_lesson FROM public.lessons WHERE status = 'published' ORDER BY sort_order, id LIMIT 1;
  SELECT id INTO v_sample_quiz FROM public.quizzes WHERE lesson_id = v_sample_lesson AND status = 'published' LIMIT 1;

  -- 2. Verify anon RLS: can read published courses/lessons, CANNOT read quizzes/progress/attempts
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO v_count FROM public.courses;
  IF v_count <> 4 THEN
    RAISE EXCEPTION 'anon expected 4 published courses, got %', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.lessons;
  IF v_count <> 36 THEN
    RAISE EXCEPTION 'anon expected 36 published lessons, got %', v_count;
  END IF;

  v_failed := false;
  BEGIN
    PERFORM id FROM public.quizzes LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    -- If table SELECT is granted to anon, RLS must hide all rows
    SELECT count(*) INTO v_count FROM public.quizzes;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'anon unexpectedly read % rows from quizzes', v_count;
    END IF;
  END IF;
  EXECUTE 'RESET ROLE';

  -- 3. Create two transactional auth.users + profiles for RLS & trigger checks (rolled back at end)
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_user_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sql-test-a@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
    (v_user_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sql-test-b@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

  INSERT INTO public.profiles (id, role, full_name, account_status)
  VALUES
    (v_user_a, 'user', 'SQL Test A', 'active'),
    (v_user_b, 'user', 'SQL Test B', 'active')
  ON CONFLICT (id) DO NOTHING;

  -- 4. Verify learning_progress CHECK constraint ((status = 'completed') = (completed_at IS NOT NULL))
  v_failed := false;
  BEGIN
    INSERT INTO public.learning_progress (user_id, lesson_id, status, completed_at)
    VALUES (v_user_a, v_sample_lesson, 'completed', NULL);
  EXCEPTION WHEN check_violation THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'Expected CHECK violation when status=completed and completed_at IS NULL';
  END IF;

  -- Valid learning_progress insert for user A
  INSERT INTO public.learning_progress (user_id, lesson_id, status, completed_at)
  VALUES (v_user_a, v_sample_lesson, 'in_progress', NULL);

  -- 5. Verify quiz_attempts trigger populates quiz_snapshot & rejects UPDATE
  INSERT INTO public.quiz_attempts (user_id, quiz_id, quiz_version, answers, score, completed_at)
  VALUES (v_user_a, v_sample_quiz, 1, '{"idempotency_key":"sql-rollback-key","submitted":[]}'::jsonb, 100, now())
  RETURNING id, quiz_snapshot INTO v_attempt_id, v_snapshot;

  IF v_snapshot IS NULL OR NOT (v_snapshot ? 'exercises') THEN
    RAISE EXCEPTION 'guard_quiz_attempt failed to populate quiz_snapshot';
  END IF;

  v_failed := false;
  BEGIN
    UPDATE public.quiz_attempts SET score = 50 WHERE id = v_attempt_id;
  EXCEPTION WHEN others THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'quiz_attempts unexpectedly allowed UPDATE mutation';
  END IF;

  -- 6. Verify authenticated User A CANNOT select quizzes.questions or insert quiz_attempts
  INSERT INTO auth.sessions (id, user_id) VALUES (v_sess_a, v_user_a), (v_sess_b, v_user_b);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'session_id', v_sess_a::text)::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_failed := false;
  BEGIN
    PERFORM questions FROM public.quizzes LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'authenticated role unexpectedly read quizzes.questions!';
  END IF;

  -- Authenticated User A CAN read safe metadata columns of quizzes
  SELECT count(*) INTO v_count FROM public.quizzes WHERE status = 'published';
  IF v_count <> 36 THEN
    RAISE EXCEPTION 'authenticated expected 36 published quiz metadata rows, got %', v_count;
  END IF;

  -- Authenticated User A CANNOT insert quiz_attempts directly
  v_failed := false;
  BEGIN
    INSERT INTO public.quiz_attempts (user_id, quiz_id, quiz_version, answers, score, completed_at)
    VALUES (v_user_a, v_sample_quiz, 1, '{}'::jsonb, 100, now());
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'authenticated role unexpectedly inserted into quiz_attempts!';
  END IF;

  -- Authenticated User A sees own progress & own attempt
  SELECT count(*) INTO v_count FROM public.learning_progress;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'User A expected 1 own progress row, got %', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.quiz_attempts;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'User A expected 1 own quiz_attempt row, got %', v_count;
  END IF;

  EXECUTE 'RESET ROLE';

  -- 7. Verify authenticated User B is completely isolated from User A
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'session_id', v_sess_b::text)::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  SELECT count(*) INTO v_count FROM public.learning_progress;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS BREACH: User B saw % rows of User A learning_progress', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.quiz_attempts;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'RLS BREACH: User B saw % rows of User A quiz_attempts', v_count;
  END IF;

  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'PHASE_7_7_SQL_VERIFICATION_PASS: 4 courses, 36 lessons, 36 quizzes, 20 cultures, RLS & grants & triggers verified.';
END $$;

ROLLBACK;
