-- Phase 7.8: Cultural Regeneration & Mentorship Transactional Verification
-- Runs entirely inside BEGIN ... ROLLBACK against Supabase Cloud Development.

BEGIN;

DO $$
DECLARE
  v_table_count integer;
  v_policy_count integer;
  v_program_count integer;
  v_milestone_count integer;
  v_session_count integer;
  v_mentor_count integer;
  v_skill_count integer;
  v_culture_count integer;
  v_course_count integer;
  v_anon_programs integer;
  v_anon_apps integer;
  v_user_a uuid := 'f7800000-0000-4000-8000-000000000001';
  v_user_b uuid := 'f7800000-0000-4000-8000-000000000002';
  v_partner_other_uid uuid := 'f7800000-0000-4000-8000-000000000003';
  v_partner_other_id uuid := 'f7800000-0000-4000-8000-000000000004';
  v_sess_a uuid := 'f7810000-0000-4000-8000-000000000001';
  v_sess_b uuid := 'f7810000-0000-4000-8000-000000000002';
  v_sess_partner uuid := 'f7810000-0000-4000-8000-000000000003';
  v_sess_mentor uuid := 'f7810000-0000-4000-8000-000000000004';
  v_cap1_program_id uuid := 'f7800000-0000-4000-8000-000000000005';
  v_cap1_milestone_id uuid := 'f7800000-0000-4000-8000-000000000006';
  v_angklung_culture_id uuid;
  v_angklung_partner_id uuid;
  v_angklung_mentor_uid uuid;
  v_angklung_skill_id uuid;
  v_app_a uuid;
  v_app_b uuid;
  v_progress_a uuid;
  v_eval_a uuid;
  v_updated integer;
  v_user_b_sees integer;
  v_dup_blocked boolean := false;
  v_cap_blocked boolean := false;
  v_self_eval_blocked boolean := false;
BEGIN
  -- 1. Baseline schema & dataset invariants
  SELECT count(*) INTO v_table_count
  FROM information_schema.tables
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
  IF v_table_count < 35 THEN
    RAISE EXCEPTION 'Expected at least 35 public tables, got %', v_table_count;
  END IF;

  SELECT count(*) INTO v_policy_count
  FROM pg_policies
  WHERE schemaname = 'public';
  IF v_policy_count < 67 THEN
    RAISE EXCEPTION 'Expected at least 67 public RLS policies, got %', v_policy_count;
  END IF;

  SELECT count(*) INTO v_program_count
  FROM public.programs
  WHERE type = 'regeneration' AND status = 'published';
  IF v_program_count <> 8 THEN
    RAISE EXCEPTION 'Expected 8 published regeneration programs, got %', v_program_count;
  END IF;

  SELECT count(*) INTO v_milestone_count
  FROM public.program_milestones pm
  JOIN public.programs p ON p.id = pm.program_id
  WHERE p.type = 'regeneration' AND p.status = 'published';
  IF v_milestone_count <> 56 THEN
    RAISE EXCEPTION 'Expected 56 milestones, got %', v_milestone_count;
  END IF;

  SELECT count(*) INTO v_session_count
  FROM public.program_sessions ps
  JOIN public.programs p ON p.id = ps.program_id
  WHERE p.type = 'regeneration' AND p.status = 'published';
  IF v_session_count <> 8 THEN
    RAISE EXCEPTION 'Expected 8 sessions, got %', v_session_count;
  END IF;

  SELECT count(*) INTO v_mentor_count
  FROM public.program_mentors pm
  JOIN public.programs p ON p.id = pm.program_id
  WHERE p.type = 'regeneration' AND p.status = 'published';
  IF v_mentor_count <> 8 THEN
    RAISE EXCEPTION 'Expected 8 mentor assignments, got %', v_mentor_count;
  END IF;

  SELECT count(*) INTO v_skill_count FROM public.skills;
  IF v_skill_count < 8 THEN
    RAISE EXCEPTION 'Expected at least 8 skills, got %', v_skill_count;
  END IF;

  SELECT count(*) INTO v_culture_count FROM public.cultures WHERE status = 'published';
  IF v_culture_count < 20 THEN
    RAISE EXCEPTION 'Expected at least 20 published cultures, got %', v_culture_count;
  END IF;

  SELECT count(*) INTO v_course_count FROM public.courses WHERE status = 'published';
  IF v_course_count <> 4 THEN
    RAISE EXCEPTION 'Expected 4 published courses, got %', v_course_count;
  END IF;

  -- Locate seeded Angklung partner, mentor, culture, and skill
  SELECT p.culture_id, p.partner_id, pm.mentor_id
  INTO v_angklung_culture_id, v_angklung_partner_id, v_angklung_mentor_uid
  FROM public.programs p
  JOIN public.program_mentors pm ON pm.program_id = p.id
  WHERE p.title = 'Pewaris Nada Angklung'
  LIMIT 1;

  SELECT id INTO v_angklung_skill_id
  FROM public.skills
  WHERE culture_id = v_angklung_culture_id
  LIMIT 1;

  -- 2. Create synthetic users, unrelated partner, and capacity=1 test program (rolled back at end)
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_user_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p78-sql-a@test.warisan.invalid', 'x', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Peserta SQL A"}'::jsonb, now(), now()),
    (v_user_b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p78-sql-b@test.warisan.invalid', 'x', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Peserta SQL B"}'::jsonb, now(), now()),
    (v_partner_other_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p78-sql-other@test.warisan.invalid', 'x', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Mitra Lain SQL"}'::jsonb, now(), now());

  INSERT INTO public.profiles (id, role, full_name, account_status)
  VALUES
    (v_user_a, 'user', 'Peserta SQL A', 'active'),
    (v_user_b, 'user', 'Peserta SQL B', 'active'),
    (v_partner_other_uid, 'partner', 'Mitra Lain SQL', 'active')
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, full_name = EXCLUDED.full_name, account_status = 'active';

  INSERT INTO public.partners (id, owner_id, name, type, description, status)
  VALUES (v_partner_other_id, v_partner_other_uid, 'Mitra Lain SQL', 'mentor', 'Uji isolasi', 'verified');

  INSERT INTO public.programs (id, culture_id, partner_id, type, title, description, capacity, status)
  VALUES (v_cap1_program_id, v_angklung_culture_id, v_angklung_partner_id, 'regeneration', 'Uji Kapasitas Satu', 'Program uji kapasitas transaksi', 1, 'draft');
  UPDATE public.programs SET status = 'pending_review' WHERE id = v_cap1_program_id;
  UPDATE public.programs SET status = 'published' WHERE id = v_cap1_program_id;

  INSERT INTO public.program_mentors (program_id, mentor_id)
  VALUES (v_cap1_program_id, v_angklung_mentor_uid);

  INSERT INTO public.program_milestones (id, program_id, title, description, sort_order)
  VALUES (v_cap1_milestone_id, v_cap1_program_id, 'Tahap Uji 1', 'Uji milestone', 1);

  -- 3. Anon RLS check
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  EXECUTE 'SET LOCAL ROLE anon';

  SELECT count(*) INTO v_anon_programs
  FROM public.programs
  WHERE type = 'regeneration' AND status = 'published';
  IF v_anon_programs <> 9 THEN
    RAISE EXCEPTION 'Anon should see 9 published regeneration programs (8 seeded + 1 temp), got %', v_anon_programs;
  END IF;

  BEGIN
    SELECT count(*) INTO v_anon_apps FROM public.program_applications;
    IF v_anon_apps <> 0 THEN
      RAISE EXCEPTION 'Anon must see 0 program_applications, got %', v_anon_apps;
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    -- Also acceptable: anon has no SELECT privilege
    NULL;
  END;

  EXECUTE 'RESET ROLE';

  -- 4. User A applies & duplicate active application is rejected (23505)
  INSERT INTO auth.sessions (id, user_id) VALUES
    (v_sess_a, v_user_a),
    (v_sess_b, v_user_b),
    (v_sess_partner, v_partner_other_uid),
    (v_sess_mentor, v_angklung_mentor_uid);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'session_id', v_sess_a::text)::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  IF auth.uid() IS DISTINCT FROM v_user_a OR NOT warisan_private.is_active() THEN
    RAISE EXCEPTION 'Pre-insert check failed: auth.uid()=%, is_active=%', auth.uid(), warisan_private.is_active();
  END IF;

  INSERT INTO public.program_applications (program_id, user_id, motivation)
  VALUES (v_cap1_program_id, v_user_a, 'Motivasi belajar uji kapasitas 1');

  SELECT id INTO v_app_a
  FROM public.program_applications
  WHERE program_id = v_cap1_program_id AND user_id = v_user_a
  ORDER BY created_at DESC
  LIMIT 1;
  IF v_app_a IS NULL THEN
    RAISE EXCEPTION 'User A could not read own submitted application';
  END IF;

  BEGIN
    INSERT INTO public.program_applications (program_id, user_id, motivation)
    VALUES (v_cap1_program_id, v_user_a, 'Duplikat aktif harus gagal');
  EXCEPTION WHEN unique_violation THEN
    v_dup_blocked := true;
  END;
  IF NOT v_dup_blocked THEN
    RAISE EXCEPTION 'Expected duplicate active application to fail with unique_violation';
  END IF;

  -- 5. User B applies to the same capacity-1 program
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'session_id', v_sess_b::text)::text, true);
  INSERT INTO public.program_applications (program_id, user_id, motivation)
  VALUES (v_cap1_program_id, v_user_b, 'Motivasi belajar uji kapasitas 2');

  SELECT id INTO v_app_b
  FROM public.program_applications
  WHERE program_id = v_cap1_program_id AND user_id = v_user_b
  ORDER BY created_at DESC
  LIMIT 1;
  IF v_app_b IS NULL THEN
    RAISE EXCEPTION 'User B could not read own submitted application';
  END IF;

  -- User B must NOT see User A's application
  SELECT count(*) INTO v_user_b_sees
  FROM public.program_applications
  WHERE id = v_app_a;
  IF v_user_b_sees <> 0 THEN
    RAISE EXCEPTION 'User B must not see User A application';
  END IF;

  -- 6. Unrelated partner tries to update User A's application -> 0 rows affected under RLS
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_other_uid::text, 'role', 'authenticated', 'session_id', v_sess_partner::text)::text, true);
  UPDATE public.program_applications SET status = 'under_review' WHERE id = v_app_a;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 0 THEN
    RAISE EXCEPTION 'Unrelated partner updated foreign program application!';
  END IF;

  -- 7. Assigned mentor accepts User A, then accepting User B hits atomic capacity trigger!
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_angklung_mentor_uid::text, 'role', 'authenticated', 'session_id', v_sess_mentor::text)::text, true);
  UPDATE public.program_applications SET status = 'under_review' WHERE id = v_app_a;
  UPDATE public.program_applications SET status = 'accepted' WHERE id = v_app_a;

  UPDATE public.program_applications SET status = 'under_review' WHERE id = v_app_b;
  BEGIN
    UPDATE public.program_applications SET status = 'accepted' WHERE id = v_app_b;
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM LIKE '%Program capacity exceeded%' THEN
      v_cap_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_cap_blocked THEN
    RAISE EXCEPTION 'Expected second acceptance into capacity=1 program to fail with Program capacity exceeded';
  END IF;

  -- 8. Milestone submission (via service role) + mentor review + self-evaluation block + evaluation + validation + completion
  EXECUTE 'RESET ROLE';
  INSERT INTO public.milestone_progress (milestone_id, application_id, evidence_path, status)
  VALUES (v_cap1_milestone_id, v_app_a, '{"schema_version":1,"summary":"Uji bukti","reflection":"Refleksi uji"}', 'submitted')
  RETURNING id INTO v_progress_a;

  UPDATE public.program_applications SET status = 'in_progress' WHERE id = v_app_a;

  -- Self-evaluation check: user_a cannot evaluate themselves
  BEGIN
    INSERT INTO public.skill_evaluations (application_id, mentor_id, score, feedback, result)
    VALUES (v_app_a, v_user_a, 100, 'Self eval harus ditolak', 'competent');
  EXCEPTION WHEN check_violation THEN
    v_self_eval_blocked := true;
  END;
  IF NOT v_self_eval_blocked THEN
    RAISE EXCEPTION 'Expected self-evaluation to be rejected by guard_mentoring';
  END IF;

  -- Mentor reviews milestone (revision -> approved), evaluates competent, validates skill, completes program
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_angklung_mentor_uid::text, 'role', 'authenticated', 'session_id', v_sess_mentor::text)::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  UPDATE public.milestone_progress
  SET status = 'rejected', reviewed_at = now()
  WHERE id = v_progress_a;

  UPDATE public.milestone_progress
  SET status = 'approved', reviewed_at = now()
  WHERE id = v_progress_a;

  INSERT INTO public.skill_evaluations (application_id, mentor_id, score, feedback, result)
  VALUES (v_app_a, v_angklung_mentor_uid, 92, 'Kompeten pada evaluasi uji transaksi', 'competent')
  RETURNING id INTO v_eval_a;

  INSERT INTO public.skill_validations (evaluation_id, skill_id, level)
  VALUES (v_eval_a, v_angklung_skill_id, 'dasar');

  UPDATE public.program_applications SET status = 'completed' WHERE id = v_app_a;

  -- 9. Cross-user isolation on progress & evaluations
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'session_id', v_sess_b::text)::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  SELECT count(*) INTO v_user_b_sees FROM public.milestone_progress WHERE application_id = v_app_a;
  IF v_user_b_sees <> 0 THEN
    RAISE EXCEPTION 'User B saw User A milestone_progress';
  END IF;

  SELECT count(*) INTO v_user_b_sees FROM public.skill_evaluations WHERE application_id = v_app_a;
  IF v_user_b_sees <> 0 THEN
    RAISE EXCEPTION 'User B saw User A skill_evaluations';
  END IF;

  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'PHASE_7_8_SQL_VERIFICATION_PASS';
END $$;

ROLLBACK;
