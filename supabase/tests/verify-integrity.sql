-- Every fixture and temporary helper is rolled back. Run only with approval
-- on the pinned development database, through a privileged SQL connection.
BEGIN;
CREATE FUNCTION pg_temp.expect_error(stmt text, expected_state text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE stmt;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE = expected_state THEN RETURN; END IF;
    RAISE;
  END;
  RAISE EXCEPTION 'Expected failure (%) for fixture statement: %', expected_state, stmt;
END $$;
CREATE FUNCTION pg_temp.check_result(passed boolean, label text) RETURNS void
LANGUAGE plpgsql AS $$ BEGIN
  IF passed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Failed: %', label; END IF;
END $$;

INSERT INTO auth.users (id, raw_user_meta_data) VALUES
  ('7a200001-0000-4000-8000-000000000001','{"full_name":"Fixture A","role":"admin"}'),
  ('7a200001-0000-4000-8000-000000000002','{"full_name":"Fixture B"}'),
  ('7a200001-0000-4000-8000-000000000003','{"full_name":"Fixture pending"}'),
  ('7a200001-0000-4000-8000-000000000004','{"full_name":"Fixture partner A"}'),
  ('7a200001-0000-4000-8000-000000000005','{"full_name":"Fixture partner B"}'),
  ('7a200001-0000-4000-8000-000000000006','{"full_name":"Fixture suspended"}'),
  ('7a200001-0000-4000-8000-000000000007','{"full_name":"Fixture admin"}');
SELECT pg_temp.check_result((SELECT role = 'user' FROM public.profiles WHERE id = '7a200001-0000-4000-8000-000000000001'), 'provisioning ignores submitted role');
UPDATE public.profiles SET role = 'partner' WHERE id IN (
  '7a200001-0000-4000-8000-000000000004','7a200001-0000-4000-8000-000000000005','7a200001-0000-4000-8000-000000000006');
UPDATE public.profiles SET account_status = 'suspended' WHERE id = '7a200001-0000-4000-8000-000000000006';
UPDATE public.profiles SET role = 'admin' WHERE id = '7a200001-0000-4000-8000-000000000007';
UPDATE auth.users SET email='fixture-admin@example.invalid', email_confirmed_at=now()
  WHERE id='7a200001-0000-4000-8000-000000000007';
INSERT INTO auth.users (id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data) VALUES
  ('7a200001-0000-4000-8000-000000000008','fixture-google@example.invalid',now(),
   '{"provider":"google","providers":["google"]}','{"full_name":"Fixture Google","role":"admin"}');
INSERT INTO auth.identities (provider_id,user_id,identity_data,provider) VALUES
  ('751087','7a200001-0000-4000-8000-000000000008',
   '{"sub":"751087","email":"fixture-google@example.invalid","email_verified":true}','google');
UPDATE auth.users SET email='fixture-partner-google@example.invalid', email_confirmed_at=now(),
    raw_app_meta_data='{"provider":"email","providers":["email","google"]}'
  WHERE id='7a200001-0000-4000-8000-000000000004';
INSERT INTO auth.identities (provider_id,user_id,identity_data,provider) VALUES
  ('751088','7a200001-0000-4000-8000-000000000004',
   '{"sub":"751088","email":"fixture-partner-google@example.invalid","email_verified":true}','google');
INSERT INTO auth.sessions (id,user_id,not_after) VALUES
  ('7a200007-0000-4000-8000-000000000004','7a200001-0000-4000-8000-000000000004',now()+interval '1 hour'),
  ('7a200007-0000-4000-8000-000000000007','7a200001-0000-4000-8000-000000000007',now()+interval '1 hour'),
  ('7a200007-0000-4000-8000-000000000008','7a200001-0000-4000-8000-000000000008',now()+interval '1 hour');
SELECT pg_temp.expect_error($fixture$INSERT INTO auth.identities (provider_id,user_id,identity_data,provider)
  VALUES ('751086','7a200001-0000-4000-8000-000000000007',
    '{"sub":"751086","email":"fixture-admin@example.invalid","email_verified":true}','google')$fixture$,'42501');
INSERT INTO public.partners (id,owner_id,name,type,status) VALUES
  ('7a200002-0000-4000-8000-000000000003','7a200001-0000-4000-8000-000000000003','Fixture pending','community','pending'),
  ('7a200002-0000-4000-8000-000000000004','7a200001-0000-4000-8000-000000000004','Fixture partner A','community','verified'),
  ('7a200002-0000-4000-8000-000000000005','7a200001-0000-4000-8000-000000000005','Fixture partner B','community','verified'),
  ('7a200002-0000-4000-8000-000000000006','7a200001-0000-4000-8000-000000000006','Fixture suspended','community','verified');
INSERT INTO public.partner_verifications(partner_id,reviewer_id,status,reviewed_at) VALUES
  ('7a200002-0000-4000-8000-000000000004','7a200001-0000-4000-8000-000000000007','approved',now());
INSERT INTO public.culture_categories (id,name,slug) VALUES
  ('7a200003-0000-4000-8000-000000000001','Fixture category','fixture-p72-test-category');
INSERT INTO public.cultures (id,category_id,name,slug,description) VALUES
  ('7a200003-0000-4000-8000-000000000002','7a200003-0000-4000-8000-000000000001','Fixture public','fixture-p72-test-published','Synthetic data'),
  ('7a200003-0000-4000-8000-000000000003','7a200003-0000-4000-8000-000000000001','Fixture draft','fixture-p72-test-draft','Synthetic data');
UPDATE public.cultures SET status = 'pending_review' WHERE slug = 'fixture-p72-test-published';
UPDATE public.cultures SET status = 'published' WHERE slug = 'fixture-p72-test-published';
INSERT INTO public.culture_sources (id,culture_id,title) VALUES
  ('7a200003-0000-4000-8000-000000000004','7a200003-0000-4000-8000-000000000003','Fixture source');
INSERT INTO public.courses (id,culture_id,title,difficulty) VALUES
  ('7a200004-0000-4000-8000-000000000001','7a200003-0000-4000-8000-000000000002','Fixture course','beginner');
INSERT INTO public.lessons (id,course_id,title,content,sort_order) VALUES
  ('7a200004-0000-4000-8000-000000000002','7a200004-0000-4000-8000-000000000001','Fixture lesson','{}',1);
INSERT INTO public.quizzes (id,lesson_id,questions,passing_score) VALUES
  ('7a200004-0000-4000-8000-000000000003','7a200004-0000-4000-8000-000000000002','[{"answer":"fixture"}]',80);
UPDATE public.courses SET status = 'pending_review' WHERE id = '7a200004-0000-4000-8000-000000000001';
UPDATE public.courses SET status = 'published' WHERE id = '7a200004-0000-4000-8000-000000000001';
UPDATE public.lessons SET status = 'pending_review' WHERE id = '7a200004-0000-4000-8000-000000000002';
UPDATE public.lessons SET status = 'published' WHERE id = '7a200004-0000-4000-8000-000000000002';
UPDATE public.quizzes SET status = 'pending_review' WHERE id = '7a200004-0000-4000-8000-000000000003';
UPDATE public.quizzes SET status = 'published' WHERE id = '7a200004-0000-4000-8000-000000000003';
INSERT INTO public.quiz_attempts (id,quiz_id,user_id,quiz_version,quiz_snapshot,answers,score,completed_at) VALUES
  ('7a200004-0000-4000-8000-000000000004','7a200004-0000-4000-8000-000000000003',
   '7a200001-0000-4000-8000-000000000001',1,'[]','[]',90,now());
SELECT pg_temp.check_result((SELECT quiz_snapshot = '[{"answer":"fixture"}]' FROM public.quiz_attempts
  WHERE id = '7a200004-0000-4000-8000-000000000004'), 'snapshot comes from published version');
SELECT pg_temp.expect_error($fixture$UPDATE public.quiz_attempts SET score = 100 WHERE id = '7a200004-0000-4000-8000-000000000004'$fixture$, '23514');

INSERT INTO public.programs (id,culture_id,partner_id,type,title,description,capacity) VALUES
  ('7a200005-0000-4000-8000-000000000001','7a200003-0000-4000-8000-000000000002','7a200002-0000-4000-8000-000000000004','experience','Fixture workshop A','Synthetic data',1),
  ('7a200005-0000-4000-8000-000000000002','7a200003-0000-4000-8000-000000000002','7a200002-0000-4000-8000-000000000005','regeneration','Fixture regeneration B','Synthetic data',1);
UPDATE public.programs SET status = 'pending_review' WHERE id::text LIKE '7a200005-%';
UPDATE public.programs SET status = 'published' WHERE id::text LIKE '7a200005-%';
INSERT INTO public.program_sessions (id,program_id,starts_at,ends_at,capacity,price) VALUES
  ('7a200005-0000-4000-8000-000000000003','7a200005-0000-4000-8000-000000000001',now()+interval '1 day',now()+interval '25 hours',1,10000),
  ('7a200005-0000-4000-8000-000000000004','7a200005-0000-4000-8000-000000000001',now()+interval '2 days',now()+interval '49 hours',1,0),
  ('7a200005-0000-4000-8000-000000000009','7a200005-0000-4000-8000-000000000001',now()+interval '3 days',now()+interval '73 hours',1,10000);
INSERT INTO public.program_applications (id,program_id,user_id) VALUES
  ('7a200005-0000-4000-8000-000000000005','7a200005-0000-4000-8000-000000000002','7a200001-0000-4000-8000-000000000001');
UPDATE public.program_applications SET status = 'under_review' WHERE id = '7a200005-0000-4000-8000-000000000005';
UPDATE public.program_applications SET status = 'accepted' WHERE id = '7a200005-0000-4000-8000-000000000005';
INSERT INTO public.program_mentors (program_id,mentor_id) VALUES
  ('7a200005-0000-4000-8000-000000000002','7a200001-0000-4000-8000-000000000005');
INSERT INTO public.skills (id,culture_id,name) VALUES
  ('7a200005-0000-4000-8000-000000000006','7a200003-0000-4000-8000-000000000002','Fixture skill'),
  ('7a200005-0000-4000-8000-000000000007','7a200003-0000-4000-8000-000000000003','Fixture cross-culture skill');
INSERT INTO public.program_milestones (id,program_id,title,sort_order) VALUES
  ('7a200005-0000-4000-8000-000000000008','7a200005-0000-4000-8000-000000000001','Fixture other milestone',1);
INSERT INTO public.audit_logs (id,action,entity_type) VALUES ('7a200006-0000-4000-8000-000000000001','fixture','fixture');
INSERT INTO public.knowledge_sources (id,title,source_type,content_hash)
VALUES ('7a200006-0000-4000-8000-000000000002','Fixture private knowledge','document',repeat('a',64));
INSERT INTO public.notifications (user_id,type,title,message) VALUES
  ('7a200001-0000-4000-8000-000000000002','fixture','Fixture B','Private test record'),
  ('7a200001-0000-4000-8000-000000000006','fixture','Fixture suspended','Private test record');
INSERT INTO storage.objects (bucket_id,name,owner_id) VALUES
  ('partner-documents','7a200002-0000-4000-8000-000000000004/fixture.pdf','7a200001-0000-4000-8000-000000000004'),
  ('portfolio-media','7a200001-0000-4000-8000-000000000002/fixture.png','7a200001-0000-4000-8000-000000000002'),
  ('program-media-private','7a200005-0000-4000-8000-000000000002/fixture.png','7a200001-0000-4000-8000-000000000005');

SELECT pg_temp.expect_error($f$INSERT INTO public.culture_locations(culture_id,location_name,location_type,province,latitude,longitude,coordinate_precision)
  VALUES ('7a200003-0000-4000-8000-000000000002','Fixture','site','Fixture',91,0,'exact')$f$, '23514');
SELECT pg_temp.expect_error($f$INSERT INTO public.culture_locations(culture_id,source_id,location_name,location_type,province,latitude,longitude,coordinate_precision)
  VALUES ('7a200003-0000-4000-8000-000000000002','7a200003-0000-4000-8000-000000000004','Fixture','site','Fixture',0,0,'exact')$f$, '23514');
SELECT pg_temp.expect_error($f$INSERT INTO public.milestone_progress(milestone_id,application_id)
  VALUES ('7a200005-0000-4000-8000-000000000008','7a200005-0000-4000-8000-000000000005')$f$, '23514');
SELECT pg_temp.expect_error($f$INSERT INTO public.bookmarks(user_id,culture_id,course_id)
  VALUES ('7a200001-0000-4000-8000-000000000001','7a200003-0000-4000-8000-000000000002','7a200004-0000-4000-8000-000000000001')$f$, '23514');
SELECT pg_temp.expect_error($f$INSERT INTO public.cultures(category_id,name,slug,description)
  VALUES ('7a20ffff-0000-4000-8000-000000000099','Fixture FK','fixture-p72-bad-fk','Fixture')$f$, '23503');
SELECT pg_temp.expect_error($f$INSERT INTO public.culture_categories(name,slug) VALUES ('Fixture duplicate','fixture-p72-test-category')$f$, '23505');
SELECT pg_temp.expect_error($f$UPDATE public.program_sessions SET price = -1 WHERE id = '7a200005-0000-4000-8000-000000000004'$f$, '23514');
SELECT pg_temp.expect_error($f$UPDATE public.program_sessions SET ends_at = starts_at WHERE id = '7a200005-0000-4000-8000-000000000004'$f$, '23514');
SELECT pg_temp.expect_error($f$UPDATE public.program_sessions SET capacity = 0 WHERE id = '7a200005-0000-4000-8000-000000000004'$f$, '23514');

SET LOCAL ROLE service_role;
DO $$
DECLARE
  actor uuid := '7a200001-0000-4000-8000-000000000001';
  partner_a uuid := '7a200001-0000-4000-8000-000000000004';
  session uuid := '7a200005-0000-4000-8000-000000000003';
  expiry_session uuid := '7a200005-0000-4000-8000-000000000009';
  booking uuid;
  payment uuid;
  other_payment uuid;
  expired_booking uuid;
BEGIN
  booking := warisan_private.reserve_booking(actor,session,1,'fixture-paid',now()+interval '30 minutes');
  PERFORM pg_temp.check_result(booking = warisan_private.reserve_booking(actor,session,1,'fixture-paid',now()+interval '31 minutes'), 'booking idempotency');
  PERFORM pg_temp.expect_error(format('SELECT warisan_private.reserve_booking(%L,%L,2,%L,now()+interval ''30 minutes'')',actor,session,'fixture-paid'),'23505');
  PERFORM pg_temp.expect_error(format('SELECT warisan_private.reserve_booking(%L,%L,1,%L,now()+interval ''30 minutes'')','7a200001-0000-4000-8000-000000000002',session,'fixture-exceeds-capacity'),'23514');
  PERFORM pg_temp.expect_error(format('SELECT warisan_private.reserve_booking(%L,%L,0,%L,now()+interval ''30 minutes'')',actor,session,'fixture-zero-seats'),'23514');
  payment := warisan_private.submit_payment(actor, booking, 'transfer', 'fixture/proof', 'fixture-payment');
  other_payment := warisan_private.submit_payment(actor, booking, 'transfer', 'fixture/proof-two', 'fixture-second-payment');
  PERFORM pg_temp.check_result(payment = warisan_private.submit_payment(actor,booking,'transfer','fixture/proof','fixture-payment'), 'payment idempotency');
  PERFORM pg_temp.check_result((SELECT status FROM public.transactions WHERE id=payment)='under_review', 'proof does not confirm receipt');
  PERFORM pg_temp.expect_error(format('SELECT warisan_private.confirm_payment(%L,%L,10000,%L)',actor,payment,'fixture-ref'),'42501');
  PERFORM pg_temp.expect_error(format('SELECT warisan_private.confirm_payment(%L,%L,9999,%L)',partner_a,payment,'fixture-ref'),'23514');
  PERFORM warisan_private.confirm_payment(partner_a,payment,10000,'fixture-ref');
  PERFORM warisan_private.confirm_payment(partner_a,payment,10000,'fixture-ref');
  PERFORM pg_temp.check_result((SELECT status FROM public.bookings WHERE id=booking)='confirmed', 'verified receipt confirms booking atomically');
  PERFORM pg_temp.expect_error(format('SELECT warisan_private.confirm_payment(%L,%L,10000,%L)',partner_a,other_payment,'fixture-ref-two'),'23514');
  expired_booking := warisan_private.reserve_booking(actor,expiry_session,1,'fixture-expiring',clock_timestamp()+interval '200 milliseconds');
  PERFORM pg_sleep(0.25);
  PERFORM pg_temp.check_result(warisan_private.expire_bookings() >= 1, 'expire function processes due holds');
  PERFORM pg_temp.check_result((SELECT status FROM public.bookings WHERE id=expired_booking)='expired', 'expired holds are persisted');
  PERFORM warisan_private.reserve_booking(actor,expiry_session,1,'fixture-released-seat',now()+interval '30 minutes');
END $$;
RESET ROLE;

SET LOCAL ROLE anon;
SELECT pg_temp.check_result((SELECT count(*) FROM public.cultures WHERE slug LIKE 'fixture-p72-test-%') = 1,'anonymous public content only');
SELECT pg_temp.expect_error('SELECT id FROM public.profiles','42501');
SELECT pg_temp.expect_error('SELECT id FROM public.knowledge_sources','42501');
SELECT pg_temp.check_result((SELECT count(name) FROM storage.objects WHERE name LIKE '7a20000%/fixture.%') = 0,'anonymous private storage denied');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT pg_temp.check_result((SELECT count(id) FROM public.profiles WHERE id::text LIKE '7a200001-%')=1,'own profile only');
WITH changed AS (UPDATE public.profiles SET bio = 'fixture cross-user' WHERE id='7a200001-0000-4000-8000-000000000002' RETURNING id)
SELECT pg_temp.check_result((SELECT count(*) FROM changed)=0,'cross-user profile update blocked');
SELECT pg_temp.expect_error('UPDATE public.profiles SET role = ''admin''','42501');
SELECT pg_temp.expect_error('UPDATE public.profiles SET account_status = ''suspended''','42501');
SELECT pg_temp.expect_error('SELECT questions FROM public.quizzes','42501');
SELECT pg_temp.expect_error('SELECT quiz_snapshot FROM public.quiz_attempts','42501');
SELECT pg_temp.expect_error('UPDATE public.transactions SET status = ''confirmed''','42501');
SELECT pg_temp.expect_error('DELETE FROM public.audit_logs','42501');
SELECT pg_temp.expect_error($f$INSERT INTO public.skill_evaluations(application_id,mentor_id,score,result)
  VALUES ('7a200005-0000-4000-8000-000000000005','7a200001-0000-4000-8000-000000000001',90,'competent')$f$,'23514');
SELECT pg_temp.check_result((SELECT count(name) FROM storage.objects WHERE name LIKE '7a200001-%/fixture.png')=0,'cross-user portfolio blocked');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000003","role":"authenticated"}',true);
SELECT pg_temp.expect_error($f$INSERT INTO public.programs(culture_id,partner_id,type,title,description)
  VALUES ('7a200003-0000-4000-8000-000000000002','7a200002-0000-4000-8000-000000000003','experience','fixture','fixture')$f$,'42501');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000004","role":"authenticated"}',true);
WITH changed AS (UPDATE public.programs SET title='Fixture unauthorized' WHERE id='7a200005-0000-4000-8000-000000000002' RETURNING id)
SELECT pg_temp.check_result((SELECT count(*) FROM changed)=0,'cross-partner update blocked');
SELECT pg_temp.check_result((SELECT count(name) FROM storage.objects WHERE name='7a200005-0000-4000-8000-000000000002/fixture.png')=0,'cross-partner program media blocked');
SELECT pg_temp.check_result((SELECT count(name) FROM storage.objects WHERE name='7a200002-0000-4000-8000-000000000004/fixture.pdf')=1,'partner document owner read');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000005","role":"authenticated"}',true);
INSERT INTO public.skill_evaluations(application_id,mentor_id,score,result)
VALUES ('7a200005-0000-4000-8000-000000000005','7a200001-0000-4000-8000-000000000005',95,'competent');
INSERT INTO public.skill_validations(evaluation_id,skill_id,level)
SELECT id,'7a200005-0000-4000-8000-000000000006','fixture' FROM public.skill_evaluations
  WHERE application_id='7a200005-0000-4000-8000-000000000005';
SELECT pg_temp.expect_error($f$INSERT INTO public.skill_validations(evaluation_id,skill_id,level)
  SELECT id,'7a200005-0000-4000-8000-000000000007','fixture' FROM public.skill_evaluations
  WHERE application_id='7a200005-0000-4000-8000-000000000005'$f$,'23514');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000006","role":"authenticated"}',true);
SELECT pg_temp.check_result((SELECT count(id) FROM public.notifications WHERE title='Fixture suspended')=0,'suspended session loses private access');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000008","role":"authenticated","session_id":"7a200007-0000-4000-8000-000000000008","amr":[{"method":"oauth"}]}',true);
SELECT pg_temp.check_result(public.current_auth_context()->>'state'='consent_required','Google session awaits explicit consent');
SELECT pg_temp.check_result((SELECT count(id) FROM public.profiles WHERE id='7a200001-0000-4000-8000-000000000008')=0,'consent pending profile hidden by RLS');
SELECT pg_temp.expect_error($f$INSERT INTO public.consent_records (user_id,consent_type,policy_version)
  VALUES ('7a200001-0000-4000-8000-000000000008','terms_of_service','development-v1')$f$,'42501');
SELECT pg_temp.expect_error($f$SELECT public.complete_google_registration(true,false,true)$f$,'22023');
SELECT public.complete_google_registration(true,true,true);
SELECT public.complete_google_registration(true,true,true);
SELECT pg_temp.check_result(public.current_auth_context()->>'role'='user','consent unlocks only an ordinary User');
SELECT pg_temp.check_result((SELECT count(id) FROM public.consent_records WHERE user_id='7a200001-0000-4000-8000-000000000008')=2,'exactly two consents after retry');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000004","role":"authenticated","session_id":"7a200007-0000-4000-8000-000000000004","amr":[{"method":"oauth"}]}',true);
SELECT pg_temp.check_result(public.current_auth_context() @> '{"role":"partner","partner_verified":true}','linked Google preserves verified Partner authorization');
SELECT pg_temp.check_result((SELECT count(name) FROM storage.objects WHERE name='7a200002-0000-4000-8000-000000000004/fixture.pdf')=1,'Google Partner retains permitted storage access');
SELECT pg_temp.check_result((SELECT count(id) FROM public.profiles WHERE id='7a200001-0000-4000-8000-000000000002')=0,'Google Partner cannot read another profile');
RESET ROLE;
UPDATE auth.identities SET identity_data=jsonb_set(identity_data,'{email_verified}','false')
  WHERE user_id='7a200001-0000-4000-8000-000000000004' AND provider='google';
SET LOCAL ROLE authenticated;
SELECT pg_temp.check_result(public.current_auth_context() IS NULL,'Google session requires a verified provider email');
SELECT pg_temp.check_result((SELECT count(name) FROM storage.objects WHERE name='7a200002-0000-4000-8000-000000000004/fixture.pdf')=0,'unverified Google session loses private Storage access');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000007","role":"authenticated","session_id":"7a200007-0000-4000-8000-000000000007","amr":[{"method":"oauth"}]}',true);
SELECT pg_temp.check_result(public.current_auth_context()->>'state'='password_required','OAuth session cannot use Admin role');
SELECT pg_temp.check_result((SELECT count(id) FROM public.audit_logs WHERE id='7a200006-0000-4000-8000-000000000001')=0,'OAuth session cannot read Admin audit');
SELECT pg_temp.check_result((SELECT count(id) FROM public.profiles WHERE id='7a200001-0000-4000-8000-000000000007')=0,'OAuth Admin session loses personal private access');

SELECT set_config('request.jwt.claims','{"sub":"7a200001-0000-4000-8000-000000000007","role":"authenticated","session_id":"7a200007-0000-4000-8000-000000000007","amr":[{"method":"password"}]}',true);
SELECT pg_temp.check_result((SELECT count(id) FROM public.audit_logs WHERE id='7a200006-0000-4000-8000-000000000001')=1,'authorized admin audit projection');
SELECT pg_temp.check_result((SELECT count(id) FROM public.knowledge_sources WHERE id='7a200006-0000-4000-8000-000000000002')=1,'authorized admin knowledge metadata');
RESET ROLE;
ROLLBACK;
SELECT 'rollback-only authorization and integrity assertions passed' AS result;
