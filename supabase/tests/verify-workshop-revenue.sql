-- Run on an isolated development database with the workshop and revenue migrations.
BEGIN;
DO $test$
DECLARE
  buyer uuid := gen_random_uuid();
  owner_a uuid := gen_random_uuid();
  owner_b uuid := gen_random_uuid();
  partner_a uuid;
  partner_b uuid;
  category uuid;
  culture uuid;
  program_a uuid;
  program_b uuid;
  session_a uuid;
  session_b uuid;
  booking uuid;
  order_suffix text := substr(gen_random_uuid()::text, 1, 8);
  order_a text := 'WARISAN-revenue-a-' || order_suffix;
  order_b text := 'WARISAN-revenue-b-' || order_suffix;
  order_expired text := 'WARISAN-revenue-e-' || order_suffix;
  order_failed text := 'WARISAN-revenue-f-' || order_suffix;
  result jsonb;
  baseline jsonb := public.warisan_workshop_revenue_report();
  payment record;
BEGIN
  INSERT INTO auth.users (id, raw_user_meta_data) VALUES (buyer, '{}'), (owner_a, '{}'), (owner_b, '{}');
  UPDATE public.profiles SET role = 'partner' WHERE id IN (owner_a, owner_b);
  INSERT INTO public.partners (owner_id, name, type, status)
    VALUES (owner_a, 'Mitra A', 'community', 'verified') RETURNING id INTO partner_a;
  INSERT INTO public.partners (owner_id, name, type, status)
    VALUES (owner_b, 'Mitra B', 'community', 'verified') RETURNING id INTO partner_b;
  INSERT INTO public.culture_categories (name, slug)
    VALUES ('Kategori Revenue', 'revenue-' || order_suffix) RETURNING id INTO category;
  INSERT INTO public.cultures (category_id, name, slug, description)
    VALUES (category, 'Budaya Revenue', 'revenue-' || order_suffix, 'Fixture') RETURNING id INTO culture;
  INSERT INTO public.programs (culture_id, partner_id, type, title, description, status, capacity)
    VALUES (culture, partner_a, 'experience', 'Workshop Mitra A', 'Fixture', 'draft', 20) RETURNING id INTO program_a;
  INSERT INTO public.programs (culture_id, partner_id, type, title, description, status, capacity)
    VALUES (culture, partner_b, 'experience', 'Workshop Mitra B', 'Fixture', 'draft', 20) RETURNING id INTO program_b;
  UPDATE public.programs SET status = 'pending_review' WHERE id IN (program_a, program_b);
  UPDATE public.programs SET status = 'published' WHERE id IN (program_a, program_b);
  INSERT INTO public.program_sessions (program_id, starts_at, ends_at, capacity, price)
    VALUES (program_a, now() + interval '2 days', now() + interval '3 days', 20, 10005) RETURNING id INTO session_a;
  INSERT INTO public.program_sessions (program_id, starts_at, ends_at, capacity, price)
    VALUES (program_b, now() + interval '2 days', now() + interval '3 days', 20, 10005) RETURNING id INTO session_b;

  FOR payment IN SELECT * FROM (VALUES
    (order_a, session_a, buyer, 1000, 'settlement', 'confirmed'),
    (order_b, session_b, buyer, 2000, 'settlement', 'confirmed'),
    (order_expired, session_a, owner_a, 2000, 'expire', 'expired'),
    (order_failed, session_a, owner_b, 2000, 'failure', 'failed')
  ) AS cases(order_id, session_id, buyer_id, bps, provider_status, status)
  LOOP
    UPDATE warisan_private.workshop_revenue_settings SET commission_bps = payment.bps;
    INSERT INTO public.bookings (session_id, user_id, status, quantity, unit_price, total_price, expires_at, idempotency_key)
      VALUES (payment.session_id, payment.buyer_id, 'awaiting_payment', 1, 10005, 10005, now() + interval '10 minutes', payment.order_id)
      RETURNING id INTO booking;
    PERFORM public.warisan_init_midtrans_payment(payment.buyer_id, booking, payment.order_id, payment.order_id, 'test', NULL);
    IF payment.order_id = order_a THEN
      result := public.warisan_workshop_revenue_report(owner_a);
      IF result ->> 'partner_balance' <> '0' OR result #>> '{history,0,commission}' <> '1001'
        OR result #>> '{history,0,partner}' <> '9004' THEN
        RAISE EXCEPTION 'Pending allocation or rounding incorrect: %', result;
      END IF;
    END IF;
    PERFORM public.warisan_reconcile_midtrans_payment(
      payment.order_id, payment.order_id, payment.provider_status, 'accept', 'gopay', '10005.00',
      payment.status, NULL, '{}', 'WRS-' || upper(substr(md5(payment.order_id), 1, 4)) || '-' || upper(substr(md5(payment.order_id), 5, 4)), repeat(md5(payment.order_id), 2)
    );
  END LOOP;

  PERFORM public.warisan_reconcile_midtrans_payment(order_a, order_a, 'settlement', 'accept', 'gopay', '10005.00', 'confirmed', NULL, '{}');
  result := public.warisan_workshop_revenue_report(owner_a);
  IF result ->> 'partner_balance' <> '9004' OR result ->> 'platform_balance' <> '1001'
    OR jsonb_array_length(result -> 'history') <> 3
    OR NOT EXISTS (
      SELECT 1 FROM public.workshop_tickets wt JOIN public.midtrans_payments mp ON mp.booking_id = wt.booking_id
      WHERE mp.provider_order_id = order_a AND wt.status = 'valid'
    ) THEN
    RAISE EXCEPTION 'Revenue, ticket, replay, or partner scope incorrect: %', result;
  END IF;
  result := public.warisan_workshop_revenue_report(owner_b);
  IF result ->> 'partner_balance' <> '8004' OR result ->> 'platform_balance' <> '2001'
    OR jsonb_array_length(result -> 'history') <> 1 THEN
    RAISE EXCEPTION 'New commission or owner scope incorrect: %', result;
  END IF;

  FOR payment IN SELECT * FROM (VALUES (1005), (2005), (2005), (1005)) AS refunds(amount)
  LOOP
    PERFORM public.warisan_reconcile_midtrans_payment(order_a, order_a, 'partial_refund', 'accept', 'gopay', '10005.00',
      'refunded', NULL, jsonb_build_object('verified_refund_idr', payment.amount));
  END LOOP;
  result := public.warisan_workshop_revenue_report(owner_a, now() - interval '1 day', 'refunded');
  IF result ->> 'partner_balance' <> '7200' OR result ->> 'platform_balance' <> '800'
    OR result ->> 'refunds' <> '2005' OR jsonb_array_length(result -> 'history') <> 1
    OR result #>> '{months,0,partner}' <> '7200' THEN
    RAISE EXCEPTION 'Cumulative refund, replay, or report filters incorrect: %', result;
  END IF;
  PERFORM public.warisan_reconcile_midtrans_payment(order_a, order_a, 'refund', 'accept', 'gopay', '10005.00',
    'refunded', NULL, '{"verified_refund_idr":10005}');
  result := public.warisan_workshop_revenue_report(owner_a);
  IF result ->> 'partner_balance' <> '0' OR result ->> 'platform_balance' <> '0'
    OR result ->> 'refunds' <> '10005' THEN
    RAISE EXCEPTION 'Full reversal incorrect: %', result;
  END IF;
  result := public.warisan_workshop_revenue_report();
  IF (result ->> 'platform_balance')::numeric - (baseline ->> 'platform_balance')::numeric <> 2001
    OR (result ->> 'partner_balance')::numeric - (baseline ->> 'partner_balance')::numeric <> 8004 THEN
    RAISE EXCEPTION 'Administrator cross-partner balance incorrect: %', result;
  END IF;
  result := public.warisan_workshop_revenue_report(owner_b, now() + interval '1 day');
  IF result ->> 'gross' <> '0' OR result ->> 'partner_balance' <> '8004'
    OR jsonb_array_length(result -> 'history') <> 0 THEN
    RAISE EXCEPTION 'Period should filter results while keeping all-time balance: %', result;
  END IF;
  IF has_function_privilege('authenticated', 'public.warisan_workshop_revenue_report(uuid,timestamptz,text)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.warisan_workshop_revenue_report(uuid,timestamptz,text)', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.warisan_workshop_revenue_report(uuid,timestamptz,text)', 'EXECUTE')
    OR has_table_privilege('service_role', 'warisan_private.workshop_revenue_shares', 'UPDATE') THEN
    RAISE EXCEPTION 'Revenue privileges incorrect';
  END IF;
END $test$;
ROLLBACK;
