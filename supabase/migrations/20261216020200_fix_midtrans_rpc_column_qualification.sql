-- Phase 7.9 hotfix: qualify column references that share names with RETURNS TABLE OUT parameters
-- in warisan_private.init_midtrans_payment and warisan_private.reconcile_midtrans_payment.
-- Zero table, column, index, or RLS changes.

CREATE OR REPLACE FUNCTION warisan_private.init_midtrans_payment(
  p_actor uuid,
  p_booking_id uuid,
  p_order_id text,
  p_retry_key text,
  p_snap_token text DEFAULT NULL,
  p_snap_redirect_url text DEFAULT NULL
) RETURNS TABLE (
  transaction_id uuid,
  provider_order_id varchar(50),
  amount bigint,
  status varchar(30),
  snap_token text,
  snap_redirect_url text,
  reused boolean
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  b public.bookings%ROWTYPE;
  existing_tx public.transactions%ROWTYPE;
  existing_mp public.midtrans_payments%ROWTYPE;
  new_tx_id uuid;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR b.user_id IS DISTINCT FROM p_actor OR NOT warisan_private.active_user(p_actor) THEN
    RAISE EXCEPTION 'Booking owner required for payment initialization' USING ERRCODE = '42501';
  END IF;
  IF b.total_price <= 0 THEN
    RAISE EXCEPTION 'Free bookings do not initialize Midtrans payments' USING ERRCODE = '23514';
  END IF;
  IF b.status <> 'awaiting_payment' OR b.expires_at IS NULL OR b.expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'Booking is not eligible for payment' USING ERRCODE = '23514';
  END IF;

  SELECT t.* INTO existing_tx
  FROM public.transactions t
  WHERE t.booking_id = b.id AND t.payment_method = 'midtrans_snap' AND t.status = 'pending'
  ORDER BY t.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    SELECT mp.* INTO existing_mp FROM public.midtrans_payments mp WHERE mp.transaction_id = existing_tx.id FOR UPDATE;
    IF p_snap_token IS NOT NULL AND existing_mp.snap_token IS NULL THEN
      UPDATE public.midtrans_payments
      SET snap_token = p_snap_token,
          snap_redirect_url = coalesce(p_snap_redirect_url, public.midtrans_payments.snap_redirect_url),
          provider_status = 'pending'
      WHERE id = existing_mp.id
      RETURNING * INTO existing_mp;
    END IF;
    RETURN QUERY SELECT
      existing_tx.id,
      existing_mp.provider_order_id,
      existing_tx.amount,
      existing_tx.status,
      existing_mp.snap_token,
      existing_mp.snap_redirect_url,
      true;
    RETURN;
  END IF;

  INSERT INTO public.transactions (booking_id, amount, payment_method, status, idempotency_key)
  VALUES (b.id, b.total_price, 'midtrans_snap', 'pending', p_retry_key)
  RETURNING id INTO new_tx_id;

  INSERT INTO public.midtrans_payments (
    transaction_id, booking_id, provider, provider_order_id,
    provider_status, gross_amount_raw, currency, snap_token, snap_redirect_url
  ) VALUES (
    new_tx_id, b.id, 'midtrans', p_order_id,
    CASE WHEN p_snap_token IS NOT NULL THEN 'pending' ELSE 'initialized' END,
    b.total_price::text || '.00', 'IDR', p_snap_token, p_snap_redirect_url
  ) RETURNING * INTO existing_mp;

  RETURN QUERY SELECT
    new_tx_id,
    existing_mp.provider_order_id,
    b.total_price,
    'pending'::varchar(30),
    existing_mp.snap_token,
    existing_mp.snap_redirect_url,
    false;
END $$;

CREATE OR REPLACE FUNCTION warisan_private.reconcile_midtrans_payment(
  p_order_id text,
  p_provider_transaction_id text,
  p_provider_status text,
  p_fraud_status text,
  p_payment_type text,
  p_gross_amount_raw text,
  p_internal_tx_status text,
  p_exception_code text,
  p_redacted_payload jsonb,
  p_ticket_code text DEFAULT NULL,
  p_qr_token_hash text DEFAULT NULL
) RETURNS TABLE (
  booking_id uuid,
  transaction_id uuid,
  booking_status varchar(30),
  transaction_status varchar(30),
  exception_code varchar(64),
  ticket_id uuid,
  ticket_code varchar(32)
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  mp public.midtrans_payments%ROWTYPE;
  t public.transactions%ROWTYPE;
  b public.bookings%ROWTYPE;
  s public.program_sessions%ROWTYPE;
  effective_tx_status text := p_internal_tx_status;
  effective_exception text := p_exception_code;
  effective_ref text;
  issued_ticket_id uuid := NULL;
  issued_ticket_code varchar(32) := NULL;
  existing_ticket public.workshop_tickets%ROWTYPE;
BEGIN
  SELECT * INTO mp FROM public.midtrans_payments WHERE provider_order_id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT * INTO b FROM public.bookings WHERE id = mp.booking_id FOR UPDATE;
  SELECT * INTO t FROM public.transactions WHERE id = mp.transaction_id FOR UPDATE;
  SELECT * INTO s FROM public.program_sessions WHERE id = b.session_id FOR UPDATE;

  effective_ref := coalesce(nullif(btrim(p_provider_transaction_id), ''), p_order_id);

  IF t.status = 'confirmed' AND effective_tx_status IN ('pending', 'failed', 'expired', 'cancelled') THEN
    UPDATE public.midtrans_payments
    SET notification_count = notification_count + 1,
        last_synced_at = clock_timestamp()
    WHERE id = mp.id;

    SELECT * INTO existing_ticket FROM public.workshop_tickets WHERE workshop_tickets.booking_id = b.id;
    RETURN QUERY SELECT b.id, t.id, b.status, t.status, mp.exception_code, existing_ticket.id, existing_ticket.ticket_code;
    RETURN;
  END IF;

  IF effective_tx_status = 'confirmed' AND t.status <> 'confirmed' THEN
    IF b.status <> 'awaiting_payment' OR b.expires_at IS NULL OR b.expires_at <= clock_timestamp() THEN
      effective_tx_status := 'review_required';
      effective_exception := coalesce(effective_exception, 'late_payment_after_expiry');
    ELSIF warisan_private.booking_seats(s.id, b.id) + b.quantity > s.capacity THEN
      effective_tx_status := 'review_required';
      effective_exception := coalesce(effective_exception, 'capacity_unavailable');
    END IF;
  END IF;

  UPDATE public.midtrans_payments
  SET provider_transaction_id = coalesce(nullif(btrim(p_provider_transaction_id), ''), public.midtrans_payments.provider_transaction_id),
      provider_status = p_provider_status,
      fraud_status = coalesce(p_fraud_status, public.midtrans_payments.fraud_status),
      payment_type = coalesce(p_payment_type, public.midtrans_payments.payment_type),
      gross_amount_raw = coalesce(nullif(btrim(p_gross_amount_raw), ''), public.midtrans_payments.gross_amount_raw),
      exception_code = coalesce(effective_exception, public.midtrans_payments.exception_code),
      notification_count = public.midtrans_payments.notification_count + 1,
      last_synced_at = clock_timestamp(),
      redacted_payload = coalesce(p_redacted_payload, '{}'::jsonb)
  WHERE id = mp.id
  RETURNING * INTO mp;

  IF effective_tx_status = 'confirmed' AND t.status <> 'confirmed' THEN
    UPDATE public.transactions
    SET status = 'confirmed',
        reference = effective_ref,
        paid_at = clock_timestamp()
    WHERE id = t.id
    RETURNING * INTO t;

    UPDATE public.bookings
    SET status = 'confirmed'
    WHERE id = b.id
    RETURNING * INTO b;

    IF p_ticket_code IS NOT NULL AND p_qr_token_hash IS NOT NULL THEN
      SELECT it.ticket_id, it.ticket_code
      INTO issued_ticket_id, issued_ticket_code
      FROM warisan_private.issue_workshop_ticket(b.id, p_ticket_code, p_qr_token_hash) it;
    END IF;
  ELSIF effective_tx_status = 'review_required' AND t.status <> 'review_required' THEN
    UPDATE public.transactions
    SET status = 'review_required',
        reference = coalesce(public.transactions.reference, effective_ref)
    WHERE id = t.id
    RETURNING * INTO t;
  ELSIF effective_tx_status IN ('expired', 'cancelled', 'failed') AND t.status = 'pending' THEN
    UPDATE public.transactions
    SET status = effective_tx_status,
        reference = coalesce(public.transactions.reference, effective_ref)
    WHERE id = t.id
    RETURNING * INTO t;

    IF b.status IN ('pending', 'awaiting_payment') THEN
      UPDATE public.bookings
      SET status = CASE WHEN effective_tx_status = 'expired' THEN 'expired' ELSE 'cancelled' END
      WHERE id = b.id
      RETURNING * INTO b;
    END IF;
  ELSIF effective_tx_status = 'refunded' AND t.status IN ('confirmed', 'refund_pending', 'review_required') THEN
    IF t.status = 'confirmed' THEN
      UPDATE public.transactions SET status = 'refund_pending' WHERE id = t.id;
    END IF;
    UPDATE public.transactions SET status = 'refunded' WHERE id = t.id RETURNING * INTO t;
    UPDATE public.workshop_tickets SET status = 'cancelled' WHERE workshop_tickets.booking_id = b.id AND status = 'valid';
    IF b.status = 'confirmed' THEN
      UPDATE public.bookings SET status = 'cancelled' WHERE id = b.id RETURNING * INTO b;
    END IF;
  END IF;

  IF issued_ticket_id IS NULL THEN
    SELECT * INTO existing_ticket FROM public.workshop_tickets WHERE workshop_tickets.booking_id = b.id;
    issued_ticket_id := existing_ticket.id;
    issued_ticket_code := existing_ticket.ticket_code;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    NULL,
    'midtrans_reconciled',
    'transaction',
    t.id,
    jsonb_build_object(
      'order_id', p_order_id,
      'provider_status', p_provider_status,
      'internal_status', t.status,
      'booking_status', b.status,
      'exception_code', mp.exception_code
    )
  );

  RETURN QUERY SELECT b.id, t.id, b.status, t.status, mp.exception_code, issued_ticket_id, issued_ticket_code;
END $$;
