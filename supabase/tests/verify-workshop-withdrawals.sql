-- Run with approved synthetic fixtures on Development. All changes roll back.
BEGIN;
DO $test$
DECLARE
  buyer uuid := gen_random_uuid();
  owner_a uuid := gen_random_uuid();
  owner_b uuid := gen_random_uuid();
  reviewer uuid := gen_random_uuid();
  partner_a uuid;
  category uuid;
  culture uuid;
  program uuid;
  session uuid;
  booking uuid;
  withdrawal_a uuid := gen_random_uuid();
  withdrawal_b uuid := gen_random_uuid();
  withdrawal_c uuid := gen_random_uuid();
  suffix text := substr(gen_random_uuid()::text, 1, 8);
  order_id text := 'WARISAN-withdrawal-' || suffix;
  totals jsonb;
BEGIN
  INSERT INTO auth.users (id, raw_user_meta_data)
    VALUES (buyer, '{}'), (owner_a, '{}'), (owner_b, '{}'), (reviewer, '{}');
  UPDATE public.profiles SET role = 'partner' WHERE id IN (owner_a, owner_b);
  UPDATE public.profiles SET role = 'admin' WHERE id = reviewer;
  INSERT INTO public.partners (owner_id, name, type, status)
    VALUES (owner_a, 'Fixture Withdrawal A', 'community', 'verified') RETURNING id INTO partner_a;
  INSERT INTO public.partners (owner_id, name, type, status)
    VALUES (owner_b, 'Fixture Withdrawal B', 'community', 'verified');
  INSERT INTO public.culture_categories (name, slug)
    VALUES ('Fixture Withdrawal', 'withdrawal-' || suffix) RETURNING id INTO category;
  INSERT INTO public.cultures (category_id, name, slug, description)
    VALUES (category, 'Fixture Withdrawal', 'withdrawal-' || suffix, 'Fixture') RETURNING id INTO culture;
  INSERT INTO public.programs (culture_id, partner_id, type, title, description, status, capacity)
    VALUES (culture, partner_a, 'experience', 'Fixture Withdrawal', 'Fixture', 'draft', 20) RETURNING id INTO program;
  UPDATE public.programs SET status = 'pending_review' WHERE id = program;
  UPDATE public.programs SET status = 'published' WHERE id = program;
  INSERT INTO public.program_sessions (program_id, starts_at, ends_at, capacity, price)
    VALUES (program, now() + interval '2 days', now() + interval '3 days', 20, 10000) RETURNING id INTO session;
  INSERT INTO public.bookings (session_id, user_id, status, quantity, unit_price, total_price, expires_at, idempotency_key)
    VALUES (session, buyer, 'awaiting_payment', 1, 10000, 10000, now() + interval '10 minutes', order_id)
    RETURNING id INTO booking;
  PERFORM public.warisan_init_midtrans_payment(buyer, booking, order_id, order_id, 'test', NULL);
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_a, 1) = 'insufficient';
  PERFORM public.warisan_reconcile_midtrans_payment(
    order_id, order_id, 'settlement', 'accept', 'qris', '10000.00',
    'confirmed', NULL, '{}', 'WRS-' || upper(substr(suffix, 1, 4)) || '-' || upper(substr(suffix, 5, 4)),
    repeat(md5(order_id), 2));

  ASSERT public.warisan_request_simulated_withdrawal(buyer, withdrawal_a, 5000) = 'forbidden';
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_a, 5000) = 'ok';
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_a, 5000) = 'ok';
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_a, 5001) = 'conflict';
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_b, 4001) = 'insufficient';
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_b, 4000) = 'ok';
  totals := public.warisan_simulated_withdrawal_report(owner_a)->'totals';
  ASSERT totals->>'available' = '0' AND totals->>'pending' = '9000';
  ASSERT jsonb_array_length(public.warisan_simulated_withdrawal_report(owner_b)->'history') = 0;
  ASSERT public.warisan_simulated_withdrawal_report(buyer) IS NULL;
  ASSERT public.warisan_review_simulated_withdrawal(owner_b, withdrawal_a, 'approved', 'Fixture') = 'forbidden';
  ASSERT public.warisan_review_simulated_withdrawal(reviewer, withdrawal_b, 'rejected', 'Fixture ditolak') = 'ok';
  ASSERT public.warisan_review_simulated_withdrawal(reviewer, withdrawal_a, 'approved', 'Fixture disetujui') = 'ok';
  ASSERT public.warisan_review_simulated_withdrawal(reviewer, withdrawal_a, 'approved', 'Fixture ulang') = 'ok';
  ASSERT public.warisan_review_simulated_withdrawal(reviewer, withdrawal_a, 'rejected', 'Fixture berubah') = 'conflict';
  ASSERT (SELECT count(*) FROM public.audit_logs WHERE entity_id = withdrawal_a) = 1;
  totals := public.warisan_simulated_withdrawal_report(owner_a)->'totals';
  ASSERT totals->>'available' = '4000' AND totals->>'pending' = '0' AND totals->>'approved' = '5000';
  ASSERT public.warisan_request_simulated_withdrawal(owner_a, withdrawal_c, 4000) = 'ok';

  PERFORM public.warisan_reconcile_midtrans_payment(
    order_id, order_id, 'partial_refund', 'accept', 'qris', '10000.00',
    'refunded', NULL, '{"verified_refund_idr":6000}');
  ASSERT public.warisan_review_simulated_withdrawal(reviewer, withdrawal_c, 'approved', 'Fixture refund') = 'insufficient';
  totals := public.warisan_simulated_withdrawal_report(owner_a)->'totals';
  ASSERT totals->>'available' = '0' AND totals->>'deficit' = '1400';
  ASSERT public.warisan_review_simulated_withdrawal(reviewer, withdrawal_c, 'rejected', 'Saldo tidak cukup') = 'ok';
  ASSERT jsonb_array_length(public.warisan_simulated_withdrawal_report(owner_a)->'history') = 3;
  ASSERT NOT has_function_privilege('authenticated', 'public.warisan_request_simulated_withdrawal(uuid,uuid,bigint)', 'EXECUTE');
  ASSERT NOT has_function_privilege('authenticated', 'public.warisan_simulated_withdrawal_report(uuid)', 'EXECUTE');
  ASSERT NOT has_function_privilege('anon', 'public.warisan_review_simulated_withdrawal(uuid,uuid,text,text)', 'EXECUTE');
END $test$;
ROLLBACK;
