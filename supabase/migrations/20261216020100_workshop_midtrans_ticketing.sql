-- Phase 7.9: Cultural Tourism, Workshop Reservation, Midtrans Snap Sandbox & QR Ticketing
-- Minimal additive migration preserving all Phase 7.2-7.8 tables, columns, and RLS policies.

-- 1. Prevent duplicate overlapping active bookings per (session_id, user_id) while allowing re-booking after expiry/cancellation.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_session_user_uidx
  ON public.bookings (session_id, user_id)
  WHERE status IN ('pending', 'awaiting_payment', 'confirmed');

-- 2. Extend transactions.status CHECK to support Midtrans terminal and reconciliation-review states.
DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT con.conname INTO constraint_name
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
  WHERE nsp.nspname = 'public'
    AND rel.relname = 'transactions'
    AND con.contype = 'c'
    AND pg_get_constraintdef(con.oid) LIKE '%under_review%'
  LIMIT 1;

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.transactions DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_status_check
  CHECK (status IN (
    'pending',
    'under_review',
    'confirmed',
    'rejected',
    'failed',
    'expired',
    'cancelled',
    'review_required',
    'refund_pending',
    'refunded'
  ));

-- 3. Dedicated Midtrans provider state table (keeps provider state cleanly separated from internal transactions/bookings).
CREATE TABLE public.midtrans_payments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id uuid NOT NULL UNIQUE REFERENCES public.transactions (id) ON DELETE RESTRICT,
  booking_id uuid NOT NULL REFERENCES public.bookings (id) ON DELETE RESTRICT,
  provider varchar(30) NOT NULL DEFAULT 'midtrans',
  provider_order_id varchar(50) NOT NULL UNIQUE,
  provider_transaction_id varchar(100),
  provider_status varchar(40) NOT NULL DEFAULT 'initialized',
  fraud_status varchar(30),
  payment_type varchar(50),
  gross_amount_raw varchar(32) NOT NULL,
  currency varchar(10) NOT NULL DEFAULT 'IDR',
  snap_token text,
  snap_redirect_url text,
  exception_code varchar(64),
  notification_count integer NOT NULL DEFAULT 0,
  last_synced_at timestamptz,
  redacted_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (provider = 'midtrans'),
  CHECK (provider_order_id ~ '^WARISAN-[A-Za-z0-9._~-]{6,42}$'),
  CHECK (currency = 'IDR'),
  CHECK (notification_count >= 0),
  CHECK (provider_status IN (
    'initialized',
    'pending',
    'settlement',
    'capture',
    'deny',
    'cancel',
    'expire',
    'failure',
    'refund',
    'partial_refund',
    'chargeback',
    'unknown'
  ))
);
ALTER TABLE public.midtrans_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.midtrans_payments FROM PUBLIC, anon, authenticated, service_role;

CREATE INDEX midtrans_payments_booking_id_idx ON public.midtrans_payments (booking_id);
CREATE INDEX midtrans_payments_exception_idx ON public.midtrans_payments (exception_code) WHERE exception_code IS NOT NULL;

CREATE TRIGGER touch_updated_at BEFORE UPDATE ON public.midtrans_payments
  FOR EACH ROW EXECUTE FUNCTION warisan_private.touch_updated_at();

-- 4. Workshop e-tickets table with opaque QR token hash and single-use atomic check-in tracking.
CREATE TABLE public.workshop_tickets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings (id) ON DELETE RESTRICT,
  session_id uuid NOT NULL REFERENCES public.program_sessions (id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  ticket_code varchar(32) NOT NULL UNIQUE,
  qr_token_hash varchar(64) NOT NULL UNIQUE,
  status varchar(20) NOT NULL DEFAULT 'valid',
  issued_at timestamptz NOT NULL DEFAULT now(),
  checked_in_at timestamptz,
  checked_in_by uuid REFERENCES public.profiles (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status IN ('valid', 'used', 'cancelled')),
  CHECK (ticket_code ~ '^WRS-[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  CHECK (qr_token_hash ~ '^[0-9a-f]{64}$'),
  CHECK (status <> 'used' OR (checked_in_at IS NOT NULL AND checked_in_by IS NOT NULL))
);
ALTER TABLE public.workshop_tickets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.workshop_tickets FROM PUBLIC, anon, authenticated, service_role;

CREATE INDEX workshop_tickets_session_status_idx ON public.workshop_tickets (session_id, status);
CREATE INDEX workshop_tickets_user_id_idx ON public.workshop_tickets (user_id);

CREATE TRIGGER touch_updated_at BEFORE UPDATE ON public.workshop_tickets
  FOR EACH ROW EXECUTE FUNCTION warisan_private.touch_updated_at();

-- 5. Least-privilege RLS policies and column grants for midtrans_payments and workshop_tickets.
GRANT SELECT (
  id, transaction_id, booking_id, provider, provider_order_id,
  provider_transaction_id, provider_status, fraud_status, payment_type,
  gross_amount_raw, currency, exception_code, last_synced_at, created_at, updated_at
) ON public.midtrans_payments TO authenticated;

CREATE POLICY midtrans_payment_participants ON public.midtrans_payments
  FOR SELECT TO authenticated
  USING (warisan_private.can_read_booking(booking_id));

GRANT SELECT (
  id, booking_id, session_id, user_id, ticket_code, status,
  issued_at, checked_in_at, checked_in_by, created_at, updated_at
) ON public.workshop_tickets TO authenticated;

CREATE POLICY workshop_ticket_participants ON public.workshop_tickets
  FOR SELECT TO authenticated
  USING (warisan_private.can_read_booking(booking_id));

-- Narrow service_role SELECT for server-side reconciliation/projection; writes go through SECURITY DEFINER routines.
GRANT SELECT ON public.midtrans_payments, public.workshop_tickets TO service_role;

-- 6. Update guard_payment to support BOTH manual proof workflow (DD-004) and Midtrans Snap workflow (DD-012)
--    including safe preservation of late-payment / financial exceptions without weakening invariants.
CREATE OR REPLACE FUNCTION warisan_private.guard_payment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  b public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = NEW.booking_id FOR UPDATE;
  IF NOT FOUND OR NEW.amount <> b.total_price OR b.total_price <= 0 THEN
    RAISE EXCEPTION 'Amount must match the paid booking' USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.payment_method = 'midtrans_snap' THEN
      IF NEW.status <> 'pending' OR NEW.paid_at IS NOT NULL
        OR b.status <> 'awaiting_payment' OR b.expires_at <= clock_timestamp() THEN
        RAISE EXCEPTION 'Invalid Midtrans payment initialization' USING ERRCODE = '23514';
      END IF;
    ELSE
      IF NEW.status NOT IN ('pending', 'under_review') OR NEW.paid_at IS NOT NULL
        OR b.status <> 'awaiting_payment' OR b.expires_at <= clock_timestamp() THEN
        RAISE EXCEPTION 'Invalid payment submission' USING ERRCODE = '23514';
      END IF;
    END IF;
  ELSE
    IF (NEW.id, NEW.booking_id, NEW.amount, NEW.payment_method, NEW.idempotency_key)
        IS DISTINCT FROM (OLD.id, OLD.booking_id, OLD.amount, OLD.payment_method, OLD.idempotency_key) THEN
      RAISE EXCEPTION 'Invalid payment change' USING ERRCODE = '23514';
    END IF;

    IF NEW.payment_method = 'midtrans_snap' THEN
      IF OLD.status <> NEW.status AND NOT (
        (OLD.status = 'pending' AND NEW.status IN ('confirmed', 'failed', 'expired', 'cancelled', 'review_required')) OR
        (OLD.status = 'review_required' AND NEW.status IN ('confirmed', 'failed', 'cancelled', 'refund_pending', 'refunded')) OR
        (OLD.status IN ('expired', 'cancelled', 'failed') AND NEW.status = 'review_required') OR
        (OLD.status = 'confirmed' AND NEW.status IN ('refund_pending', 'refunded', 'review_required')) OR
        (OLD.status = 'refund_pending' AND NEW.status = 'refunded')
      ) THEN
        RAISE EXCEPTION 'Invalid Midtrans payment transition' USING ERRCODE = '23514';
      END IF;
    ELSE
      IF OLD.status <> NEW.status AND NOT (
        (OLD.status = 'pending' AND NEW.status = 'under_review') OR
        (OLD.status = 'under_review' AND NEW.status IN ('confirmed', 'rejected')) OR
        (OLD.status = 'rejected' AND NEW.status = 'under_review') OR
        (OLD.status = 'confirmed' AND NEW.status = 'refund_pending') OR
        (OLD.status = 'refund_pending' AND NEW.status = 'refunded')
      ) THEN
        RAISE EXCEPTION 'Invalid payment change' USING ERRCODE = '23514';
      END IF;
    END IF;

    IF OLD.status IN ('confirmed', 'refund_pending', 'refunded')
       AND (NEW.reference, NEW.proof_path, NEW.paid_at) IS DISTINCT FROM (OLD.reference, OLD.proof_path, OLD.paid_at) THEN
      RAISE EXCEPTION 'Confirmed payment audit fields are immutable' USING ERRCODE = '23514';
    END IF;
  END IF;

  IF NEW.status = 'under_review' AND nullif(btrim(NEW.proof_path), '') IS NULL THEN
    RAISE EXCEPTION 'Payment review requires evidence' USING ERRCODE = '23514';
  END IF;

  IF NEW.status = 'confirmed' AND (b.status <> 'awaiting_payment' OR b.expires_at <= clock_timestamp()) THEN
    RAISE EXCEPTION 'Payment requires an active booking hold' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END $$;

-- 7. Constrained SECURITY DEFINER routines for Phase 7.9 bookings, Midtrans payments, e-tickets, and atomic QR check-in.

CREATE OR REPLACE FUNCTION warisan_private.issue_workshop_ticket(
  p_booking_id uuid,
  p_ticket_code text,
  p_qr_token_hash text
) RETURNS TABLE (
  ticket_id uuid,
  ticket_code varchar(32),
  status varchar(20),
  issued_at timestamptz,
  already_existed boolean
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  b public.bookings%ROWTYPE;
  existing public.workshop_tickets%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found' USING ERRCODE = '23503';
  END IF;
  IF b.status NOT IN ('confirmed', 'completed') THEN
    RAISE EXCEPTION 'Ticket issuance requires a confirmed booking' USING ERRCODE = '23514';
  END IF;
  IF b.total_price > 0 AND NOT EXISTS (
    SELECT 1 FROM public.transactions t WHERE t.booking_id = b.id AND t.status = 'confirmed'
  ) THEN
    RAISE EXCEPTION 'Paid booking requires verified payment before ticket issuance' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO existing FROM public.workshop_tickets WHERE booking_id = b.id;
  IF FOUND THEN
    RETURN QUERY SELECT existing.id, existing.ticket_code, existing.status, existing.issued_at, true;
    RETURN;
  END IF;

  INSERT INTO public.workshop_tickets (booking_id, session_id, user_id, ticket_code, qr_token_hash, status)
  VALUES (b.id, b.session_id, b.user_id, p_ticket_code, p_qr_token_hash, 'valid')
  RETURNING id, workshop_tickets.ticket_code, workshop_tickets.status, workshop_tickets.issued_at
  INTO existing.id, existing.ticket_code, existing.status, existing.issued_at;

  RETURN QUERY SELECT existing.id, existing.ticket_code, existing.status, existing.issued_at, false;
END $$;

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

  -- Reuse active pending Midtrans transaction for the same booking (prevents duplicate provider orders)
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
          snap_redirect_url = coalesce(p_snap_redirect_url, snap_redirect_url),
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

  -- Guard against stale out-of-order notifications regressing a confirmed payment unless genuine refund/review
  IF t.status = 'confirmed' AND effective_tx_status IN ('pending', 'failed', 'expired', 'cancelled') THEN
    UPDATE public.midtrans_payments
    SET notification_count = notification_count + 1,
        last_synced_at = clock_timestamp()
    WHERE id = mp.id;

    SELECT * INTO existing_ticket FROM public.workshop_tickets WHERE workshop_tickets.booking_id = b.id;
    RETURN QUERY SELECT b.id, t.id, b.status, t.status, mp.exception_code, existing_ticket.id, existing_ticket.ticket_code;
    RETURN;
  END IF;

  -- Check late-payment or over-capacity exception when provider reports paid
  IF effective_tx_status = 'confirmed' AND t.status <> 'confirmed' THEN
    IF b.status <> 'awaiting_payment' OR b.expires_at IS NULL OR b.expires_at <= clock_timestamp() THEN
      effective_tx_status := 'review_required';
      effective_exception := coalesce(effective_exception, 'late_payment_after_expiry');
    ELSIF warisan_private.booking_seats(s.id, b.id) + b.quantity > s.capacity THEN
      effective_tx_status := 'review_required';
      effective_exception := coalesce(effective_exception, 'capacity_unavailable');
    END IF;
  END IF;

  -- Update midtrans_payments provider record
  UPDATE public.midtrans_payments
  SET provider_transaction_id = coalesce(nullif(btrim(p_provider_transaction_id), ''), provider_transaction_id),
      provider_status = p_provider_status,
      fraud_status = coalesce(p_fraud_status, fraud_status),
      payment_type = coalesce(p_payment_type, payment_type),
      gross_amount_raw = coalesce(nullif(btrim(p_gross_amount_raw), ''), gross_amount_raw),
      exception_code = coalesce(effective_exception, exception_code),
      notification_count = notification_count + 1,
      last_synced_at = clock_timestamp(),
      redacted_payload = coalesce(p_redacted_payload, '{}'::jsonb)
  WHERE id = mp.id
  RETURNING * INTO mp;

  -- Apply internal transaction & booking state atomically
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
        reference = coalesce(reference, effective_ref)
    WHERE id = t.id
    RETURNING * INTO t;
  ELSIF effective_tx_status IN ('expired', 'cancelled', 'failed') AND t.status = 'pending' THEN
    UPDATE public.transactions
    SET status = effective_tx_status,
        reference = coalesce(reference, effective_ref)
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

CREATE OR REPLACE FUNCTION warisan_private.cancel_unpaid_booking(
  p_actor uuid,
  p_booking_id uuid
) RETURNS TABLE (
  booking_id uuid,
  status varchar(30)
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  b public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR b.user_id IS DISTINCT FROM p_actor OR NOT warisan_private.active_user(p_actor) THEN
    RAISE EXCEPTION 'Booking owner required' USING ERRCODE = '42501';
  END IF;
  IF b.status = 'cancelled' THEN
    RETURN QUERY SELECT b.id, b.status;
    RETURN;
  END IF;
  IF b.status NOT IN ('pending', 'awaiting_payment') THEN
    RAISE EXCEPTION 'Only unpaid reservations can be cancelled directly' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.transactions t
    WHERE t.booking_id = b.id AND t.status IN ('confirmed', 'review_required', 'refund_pending', 'refunded')
  ) THEN
    RAISE EXCEPTION 'Booking has a settled or under-review payment' USING ERRCODE = '23514';
  END IF;

  UPDATE public.transactions
  SET status = 'cancelled'
  WHERE transactions.booking_id = b.id AND transactions.status = 'pending';

  UPDATE public.midtrans_payments
  SET provider_status = 'cancel', last_synced_at = clock_timestamp()
  WHERE midtrans_payments.booking_id = b.id AND provider_status IN ('initialized', 'pending');

  UPDATE public.bookings SET status = 'cancelled' WHERE id = b.id RETURNING * INTO b;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (p_actor, 'booking_cancelled', 'booking', b.id, jsonb_build_object('reason', 'user_cancelled_unpaid'));

  RETURN QUERY SELECT b.id, b.status;
END $$;

CREATE OR REPLACE FUNCTION warisan_private.checkin_workshop_ticket(
  p_partner_actor uuid,
  p_session_id uuid,
  p_ticket_code text DEFAULT NULL,
  p_qr_token_hash text DEFAULT NULL,
  p_now timestamptz DEFAULT clock_timestamp()
) RETURNS TABLE (
  outcome varchar(40),
  ticket_id uuid,
  booking_id uuid,
  ticket_code varchar(32),
  participant_name text,
  checked_in_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  s public.program_sessions%ROWTYPE;
  t public.workshop_tickets%ROWTYPE;
  b public.bookings%ROWTYPE;
  participant_display text;
BEGIN
  IF p_partner_actor IS NULL OR NOT warisan_private.active_user(p_partner_actor) THEN
    RAISE EXCEPTION 'Authenticated verified partner required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO s FROM public.program_sessions WHERE id = p_session_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop session not found' USING ERRCODE = '23503';
  END IF;

  IF NOT warisan_private.my_program(s.program_id) AND NOT EXISTS (
    SELECT 1 FROM public.programs p
    WHERE p.id = s.program_id AND warisan_private.owns_partner(p_partner_actor, p.partner_id)
  ) THEN
    RAISE EXCEPTION 'Unauthorized partner for this workshop session' USING ERRCODE = '42501';
  END IF;

  IF p_qr_token_hash IS NOT NULL THEN
    SELECT * INTO t FROM public.workshop_tickets WHERE qr_token_hash = p_qr_token_hash FOR UPDATE;
  ELSIF p_ticket_code IS NOT NULL THEN
    SELECT * INTO t FROM public.workshop_tickets WHERE upper(workshop_tickets.ticket_code) = upper(btrim(p_ticket_code)) FOR UPDATE;
  ELSE
    RAISE EXCEPTION 'Ticket code or QR token required' USING ERRCODE = '23514';
  END IF;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'invalid_ticket'::varchar(40), NULL::uuid, NULL::uuid, NULL::varchar(32), NULL::text, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT full_name INTO participant_display FROM public.profiles WHERE id = t.user_id;

  IF t.session_id <> p_session_id THEN
    RETURN QUERY SELECT 'wrong_session'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
    RETURN;
  END IF;

  IF t.status = 'used' THEN
    RETURN QUERY SELECT 'already_used'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
    RETURN;
  END IF;

  IF t.status = 'cancelled' THEN
    RETURN QUERY SELECT 'cancelled_ticket'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
    RETURN;
  END IF;

  SELECT * INTO b FROM public.bookings WHERE id = t.booking_id FOR UPDATE;
  IF b.status <> 'confirmed' THEN
    RETURN QUERY SELECT 'booking_not_confirmed'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
    RETURN;
  END IF;

  IF b.total_price > 0 AND NOT EXISTS (
    SELECT 1 FROM public.transactions tx WHERE tx.booking_id = b.id AND tx.status = 'confirmed'
  ) THEN
    RETURN QUERY SELECT 'payment_unverified'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
    RETURN;
  END IF;

  -- Attendance window: 2 hours before session start until 1 hour after session end
  IF p_now < (s.starts_at - interval '2 hours') OR p_now > (s.ends_at + interval '1 hour') THEN
    RETURN QUERY SELECT 'outside_attendance_window'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
    RETURN;
  END IF;

  UPDATE public.workshop_tickets
  SET status = 'used',
      checked_in_at = p_now,
      checked_in_by = p_partner_actor
  WHERE id = t.id AND status = 'valid'
  RETURNING * INTO t;

  UPDATE public.bookings SET status = 'completed' WHERE id = b.id AND status = 'confirmed';

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_partner_actor,
    'workshop_ticket_checked_in',
    'workshop_ticket',
    t.id,
    jsonb_build_object('booking_id', b.id, 'session_id', p_session_id, 'ticket_code', t.ticket_code)
  );

  RETURN QUERY SELECT 'checked_in'::varchar(40), t.id, t.booking_id, t.ticket_code, participant_display, t.checked_in_at;
END $$;

-- 8. Expose narrow service_role-only PostgREST RPC wrappers in public (matching 20261209010100_auth_foundation.sql).

CREATE OR REPLACE FUNCTION public.warisan_reserve_workshop_booking(
  p_actor uuid,
  p_session_id uuid,
  p_quantity integer,
  p_retry_key text,
  p_hold_until timestamptz
) RETURNS uuid
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.reserve_booking(p_actor, p_session_id, p_quantity, p_retry_key, p_hold_until);
$$;

CREATE OR REPLACE FUNCTION public.warisan_expire_due_bookings(
  p_batch_size integer DEFAULT 100
) RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.expire_bookings(p_batch_size);
$$;

CREATE OR REPLACE FUNCTION public.warisan_issue_workshop_ticket(
  p_booking_id uuid,
  p_ticket_code text,
  p_qr_token_hash text
) RETURNS TABLE (
  ticket_id uuid,
  ticket_code varchar(32),
  status varchar(20),
  issued_at timestamptz,
  already_existed boolean
)
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT * FROM warisan_private.issue_workshop_ticket(p_booking_id, p_ticket_code, p_qr_token_hash);
$$;

CREATE OR REPLACE FUNCTION public.warisan_init_midtrans_payment(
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
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT * FROM warisan_private.init_midtrans_payment(
    p_actor, p_booking_id, p_order_id, p_retry_key, p_snap_token, p_snap_redirect_url
  );
$$;

CREATE OR REPLACE FUNCTION public.warisan_reconcile_midtrans_payment(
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
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT * FROM warisan_private.reconcile_midtrans_payment(
    p_order_id, p_provider_transaction_id, p_provider_status, p_fraud_status,
    p_payment_type, p_gross_amount_raw, p_internal_tx_status, p_exception_code,
    p_redacted_payload, p_ticket_code, p_qr_token_hash
  );
$$;

CREATE OR REPLACE FUNCTION public.warisan_cancel_unpaid_booking(
  p_actor uuid,
  p_booking_id uuid
) RETURNS TABLE (
  booking_id uuid,
  status varchar(30)
)
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT * FROM warisan_private.cancel_unpaid_booking(p_actor, p_booking_id);
$$;

CREATE OR REPLACE FUNCTION public.warisan_checkin_workshop_ticket(
  p_partner_actor uuid,
  p_session_id uuid,
  p_ticket_code text DEFAULT NULL,
  p_qr_token_hash text DEFAULT NULL,
  p_now timestamptz DEFAULT clock_timestamp()
) RETURNS TABLE (
  outcome varchar(40),
  ticket_id uuid,
  booking_id uuid,
  ticket_code varchar(32),
  participant_name text,
  checked_in_at timestamptz
)
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT * FROM warisan_private.checkin_workshop_ticket(
    p_partner_actor, p_session_id, p_ticket_code, p_qr_token_hash, p_now
  );
$$;

REVOKE ALL ON FUNCTION warisan_private.issue_workshop_ticket(uuid, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION warisan_private.init_midtrans_payment(uuid, uuid, text, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION warisan_private.reconcile_midtrans_payment(text, text, text, text, text, text, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION warisan_private.cancel_unpaid_booking(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION warisan_private.checkin_workshop_ticket(uuid, uuid, text, text, timestamptz) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.warisan_reserve_workshop_booking(uuid, uuid, integer, text, timestamptz) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_expire_due_bookings(integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_issue_workshop_ticket(uuid, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_init_midtrans_payment(uuid, uuid, text, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_reconcile_midtrans_payment(text, text, text, text, text, text, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_cancel_unpaid_booking(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_checkin_workshop_ticket(uuid, uuid, text, text, timestamptz) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.warisan_reserve_workshop_booking(uuid, uuid, integer, text, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_expire_due_bookings(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_issue_workshop_ticket(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_init_midtrans_payment(uuid, uuid, text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_reconcile_midtrans_payment(text, text, text, text, text, text, text, text, jsonb, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_cancel_unpaid_booking(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_checkin_workshop_ticket(uuid, uuid, text, text, timestamptz) TO service_role;
