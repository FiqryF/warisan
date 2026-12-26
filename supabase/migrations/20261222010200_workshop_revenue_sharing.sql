-- Sandbox only. Historical orders are intentionally not re-priced.
CREATE TABLE warisan_private.workshop_revenue_settings (
  environment text PRIMARY KEY CHECK (environment = 'sandbox'),
  commission_bps integer NOT NULL CHECK (commission_bps BETWEEN 0 AND 10000)
);
INSERT INTO warisan_private.workshop_revenue_settings VALUES ('sandbox', 1000);

CREATE TABLE warisan_private.workshop_revenue_shares (
  transaction_id uuid PRIMARY KEY REFERENCES public.midtrans_payments (transaction_id) ON DELETE RESTRICT,
  partner_id uuid NOT NULL REFERENCES public.partners (id) ON DELETE RESTRICT,
  environment text NOT NULL CHECK (environment = 'sandbox'),
  gross_idr bigint NOT NULL CHECK (gross_idr > 0),
  commission_bps integer NOT NULL CHECK (commission_bps BETWEEN 0 AND 10000),
  commission_idr bigint NOT NULL CHECK (commission_idr = round(gross_idr::numeric * commission_bps / 10000)),
  partner_idr bigint NOT NULL CHECK (partner_idr = gross_idr - commission_idr),
  recognized_at timestamptz,
  refunded_idr bigint NOT NULL DEFAULT 0 CHECK (refunded_idr BETWEEN 0 AND gross_idr)
);
CREATE INDEX workshop_revenue_shares_partner_idx
  ON warisan_private.workshop_revenue_shares (partner_id);
ALTER TABLE warisan_private.workshop_revenue_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE warisan_private.workshop_revenue_shares ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON warisan_private.workshop_revenue_settings, warisan_private.workshop_revenue_shares
  FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION warisan_private.snapshot_workshop_revenue() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO warisan_private.workshop_revenue_shares (
    transaction_id, partner_id, environment, gross_idr, commission_bps, commission_idr, partner_idr
  )
  SELECT t.id, p.partner_id, cfg.environment, t.amount, cfg.commission_bps,
    split.commission, t.amount - split.commission
  FROM public.transactions t
  JOIN public.bookings b ON b.id = t.booking_id
  JOIN public.program_sessions s ON s.id = b.session_id
  JOIN public.programs p ON p.id = s.program_id
  JOIN warisan_private.workshop_revenue_settings cfg ON cfg.environment = 'sandbox'
  CROSS JOIN LATERAL (SELECT round(t.amount::numeric * cfg.commission_bps / 10000)::bigint AS commission) split
  WHERE t.id = NEW.transaction_id AND b.id = NEW.booking_id AND p.type = 'experience';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop revenue snapshot could not be created';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION warisan_private.recognize_workshop_revenue() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE warisan_private.workshop_revenue_shares r
  SET recognized_at = NEW.paid_at
  FROM public.midtrans_payments mp
  WHERE r.transaction_id = NEW.id AND mp.transaction_id = NEW.id
    AND r.recognized_at IS NULL AND mp.last_synced_at IS NOT NULL
    AND (mp.provider_status = 'settlement' OR (mp.provider_status = 'capture' AND coalesce(lower(btrim(mp.fraud_status)), '') NOT IN ('deny', 'challenge')));
  RETURN NEW;
END $$;

CREATE FUNCTION warisan_private.reverse_workshop_revenue() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  cumulative_refund bigint;
BEGIN
  IF NEW.provider_status IN ('refund', 'partial_refund', 'chargeback')
    AND jsonb_typeof(NEW.redacted_payload -> 'verified_refund_idr') = 'number' THEN
    cumulative_refund := (NEW.redacted_payload ->> 'verified_refund_idr')::bigint;
    UPDATE warisan_private.workshop_revenue_shares
    SET refunded_idr = cumulative_refund
    WHERE transaction_id = NEW.transaction_id
      AND cumulative_refund > refunded_idr AND cumulative_refund <= gross_idr;
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION warisan_private.snapshot_workshop_revenue(),
  warisan_private.recognize_workshop_revenue(), warisan_private.reverse_workshop_revenue()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER snapshot_workshop_revenue AFTER INSERT ON public.midtrans_payments
FOR EACH ROW EXECUTE FUNCTION warisan_private.snapshot_workshop_revenue();
CREATE TRIGGER recognize_workshop_revenue AFTER UPDATE OF status ON public.transactions
FOR EACH ROW WHEN (NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION warisan_private.recognize_workshop_revenue();
CREATE TRIGGER reverse_workshop_revenue AFTER UPDATE OF redacted_payload ON public.midtrans_payments
FOR EACH ROW EXECUTE FUNCTION warisan_private.reverse_workshop_revenue();

CREATE FUNCTION public.warisan_workshop_revenue_report(
  p_owner_id uuid DEFAULT NULL,
  p_since timestamptz DEFAULT NULL,
  p_status text DEFAULT NULL
) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH scoped AS (
    SELECT t.id, t.status, t.created_at, p.title,
      partner.name AS partner_name, coalesce(r.gross_idr, t.amount) AS amount, r.commission_bps, r.commission_idr, r.partner_idr,
      r.recognized_at, coalesce(r.refunded_idr, 0) AS refunded_idr,
      r.commission_idr - round(r.refunded_idr::numeric * r.commission_bps / 10000) AS retained_commission
    FROM public.midtrans_payments mp
    JOIN public.transactions t ON t.id = mp.transaction_id
    JOIN public.bookings b ON b.id = mp.booking_id
    JOIN public.program_sessions s ON s.id = b.session_id
    JOIN public.programs p ON p.id = s.program_id
    LEFT JOIN warisan_private.workshop_revenue_shares r ON r.transaction_id = t.id
    JOIN public.partners partner ON partner.id = coalesce(r.partner_id, p.partner_id)
    WHERE p.type = 'experience' AND (r.environment = 'sandbox' OR r.transaction_id IS NULL)
      AND (p_owner_id IS NULL OR (partner.owner_id = p_owner_id AND partner.status = 'verified'))
  ), earned AS (
    SELECT *, amount - refunded_idr - retained_commission AS retained_partner
    FROM scoped WHERE recognized_at IS NOT NULL
  ), period_earned AS (
    SELECT * FROM earned WHERE (p_since IS NULL OR recognized_at >= p_since)
      AND (p_status IS NULL OR status = p_status)
  ), monthly AS (
    SELECT to_char(recognized_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS month,
      sum(retained_commission)::text AS platform, sum(retained_partner)::text AS partner
    FROM period_earned GROUP BY 1 ORDER BY 1 DESC LIMIT 12
  ), history AS (
    SELECT id, status, created_at, title, partner_name, commission_bps,
      amount::text AS gross, commission_idr::text AS commission, partner_idr::text AS partner,
      refunded_idr::text AS refund, recognized_at
    FROM scoped
    WHERE (p_since IS NULL OR created_at >= p_since)
      AND (p_status IS NULL OR status = p_status)
    ORDER BY created_at DESC, id LIMIT 150
  )
  SELECT jsonb_build_object(
    'gross', coalesce((SELECT sum(amount) FROM period_earned), 0)::text,
    'commission', coalesce((SELECT sum(retained_commission) FROM period_earned), 0)::text,
    'partner', coalesce((SELECT sum(retained_partner) FROM period_earned), 0)::text,
    'refunds', coalesce((SELECT sum(refunded_idr) FROM period_earned), 0)::text,
    'platform_balance', coalesce((SELECT sum(retained_commission) FROM earned), 0)::text,
    'partner_balance', coalesce((SELECT sum(retained_partner) FROM earned), 0)::text,
    'months', coalesce((SELECT jsonb_agg(to_jsonb(monthly) ORDER BY month) FROM monthly), '[]'::jsonb),
    'history', coalesce((SELECT jsonb_agg(to_jsonb(history) ORDER BY created_at DESC, id) FROM history), '[]'::jsonb)
  )
$$;
REVOKE ALL ON FUNCTION public.warisan_workshop_revenue_report(uuid, timestamptz, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.warisan_workshop_revenue_report(uuid, timestamptz, text) TO service_role;
