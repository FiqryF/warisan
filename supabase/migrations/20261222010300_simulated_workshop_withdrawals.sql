CREATE TABLE warisan_private.workshop_withdrawals (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL REFERENCES public.partners(id),
  amount_idr bigint NOT NULL CHECK (amount_idr BETWEEN 1 AND 9007199254740991),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  reviewed_at timestamptz,
  reviewer_id uuid REFERENCES public.profiles(id),
  review_note text CHECK (char_length(review_note) BETWEEN 5 AND 500),
  CHECK (
    (status = 'pending' AND reviewed_at IS NULL AND reviewer_id IS NULL AND review_note IS NULL)
    OR (status <> 'pending' AND reviewed_at IS NOT NULL AND reviewer_id IS NOT NULL AND review_note IS NOT NULL)
  )
);
CREATE INDEX workshop_withdrawals_partner_idx
  ON warisan_private.workshop_withdrawals(partner_id, requested_at DESC);
CREATE INDEX workshop_withdrawals_queue_idx
  ON warisan_private.workshop_withdrawals(status, requested_at DESC);
ALTER TABLE warisan_private.workshop_withdrawals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON warisan_private.workshop_withdrawals FROM PUBLIC, anon, authenticated, service_role;

-- Serialize withdrawals and refund deltas for the same partner.
CREATE FUNCTION warisan_private.lock_workshop_withdrawals(p_partner_id uuid)
RETURNS void LANGUAGE sql SET search_path = '' AS $$
  SELECT pg_advisory_xact_lock(hashtextextended('workshop-withdrawal:' || p_partner_id::text, 0))
$$;

CREATE FUNCTION warisan_private.lock_workshop_withdrawals_on_refund()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  PERFORM warisan_private.lock_workshop_withdrawals(OLD.partner_id);
  RETURN NEW;
END $$;
CREATE TRIGGER lock_workshop_withdrawals_on_refund
BEFORE UPDATE OF refunded_idr ON warisan_private.workshop_revenue_shares
FOR EACH ROW WHEN (OLD.refunded_idr IS DISTINCT FROM NEW.refunded_idr)
EXECUTE FUNCTION warisan_private.lock_workshop_withdrawals_on_refund();

CREATE FUNCTION warisan_private.workshop_withdrawal_totals(p_partner_id uuid)
RETURNS TABLE (earned numeric, pending numeric, approved numeric)
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT
    coalesce((SELECT sum(r.partner_idr - r.refunded_idr +
      round(r.refunded_idr::numeric * r.commission_bps / 10000))
      FROM warisan_private.workshop_revenue_shares r
      WHERE r.partner_id = p_partner_id AND r.environment = 'sandbox' AND r.recognized_at IS NOT NULL), 0),
    coalesce(sum(w.amount_idr) FILTER (WHERE w.status = 'pending'), 0),
    coalesce(sum(w.amount_idr) FILTER (WHERE w.status = 'approved'), 0)
  FROM warisan_private.workshop_withdrawals w WHERE w.partner_id = p_partner_id
$$;

CREATE FUNCTION public.warisan_simulated_withdrawal_report(p_actor uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor_role text;
  partner uuid;
  totals jsonb;
  history jsonb;
BEGIN
  SELECT p.role INTO actor_role FROM public.profiles p
    WHERE p.id = p_actor AND p.account_status = 'active';
  IF actor_role = 'partner' THEN
    SELECT p.id INTO partner FROM public.partners p WHERE p.owner_id = p_actor AND p.status = 'verified';
    IF partner IS NULL THEN RETURN NULL; END IF;
    SELECT jsonb_build_object(
      'available', greatest(0, t.earned - t.pending - t.approved)::text,
      'pending', t.pending::text, 'approved', t.approved::text,
      'deficit', greatest(0, t.approved - t.earned)::text
    ) INTO totals FROM warisan_private.workshop_withdrawal_totals(partner) t;
  ELSIF actor_role IS DISTINCT FROM 'admin' THEN
    RETURN NULL;
  END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(h) ORDER BY (h.status = 'pending') DESC, h.requested_at DESC, h.id), '[]'::jsonb)
  INTO history FROM (
    SELECT w.id, p.name AS partner_name, w.amount_idr::text AS amount, w.status,
      w.requested_at, w.reviewed_at, w.review_note
    FROM warisan_private.workshop_withdrawals w JOIN public.partners p ON p.id = w.partner_id
    WHERE actor_role = 'admin' OR w.partner_id = partner
    ORDER BY (w.status = 'pending') DESC, w.requested_at DESC, w.id
    LIMIT 150
  ) h;
  RETURN jsonb_build_object('totals', totals, 'history', history);
END $$;

CREATE FUNCTION public.warisan_request_simulated_withdrawal(p_actor uuid, p_id uuid, p_amount bigint)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  partner uuid;
  previous warisan_private.workshop_withdrawals%ROWTYPE;
BEGIN
  IF p_id IS NULL OR p_amount IS NULL OR p_amount NOT BETWEEN 1 AND 9007199254740991 THEN RETURN 'invalid'; END IF;
  SELECT p.id INTO partner FROM public.partners p JOIN public.profiles u ON u.id = p.owner_id
    WHERE u.id = p_actor AND u.role = 'partner' AND u.account_status = 'active' AND p.status = 'verified';
  IF partner IS NULL THEN RETURN 'forbidden'; END IF;
  PERFORM warisan_private.lock_workshop_withdrawals(partner);
  SELECT * INTO previous FROM warisan_private.workshop_withdrawals w WHERE w.id = p_id;
  IF FOUND THEN
    IF previous.partner_id = partner AND previous.amount_idr = p_amount THEN RETURN 'ok'; END IF;
    RETURN 'conflict';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM warisan_private.workshop_withdrawal_totals(partner) t
    WHERE t.earned - t.pending - t.approved >= p_amount) THEN RETURN 'insufficient'; END IF;
  INSERT INTO warisan_private.workshop_withdrawals(id, partner_id, amount_idr)
    VALUES (p_id, partner, p_amount) ON CONFLICT (id) DO NOTHING;
  IF NOT FOUND THEN RETURN 'conflict'; END IF;
  RETURN 'ok';
END $$;

CREATE FUNCTION public.warisan_review_simulated_withdrawal(p_actor uuid, p_id uuid, p_decision text, p_note text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  withdrawal warisan_private.workshop_withdrawals%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_actor AND p.role = 'admin'
    AND p.account_status = 'active') THEN RETURN 'forbidden'; END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('approved','rejected')
    OR p_note IS NULL OR char_length(btrim(p_note)) NOT BETWEEN 5 AND 500 THEN RETURN 'invalid'; END IF;
  SELECT * INTO withdrawal FROM warisan_private.workshop_withdrawals w WHERE w.id = p_id;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  PERFORM warisan_private.lock_workshop_withdrawals(withdrawal.partner_id);
  SELECT * INTO withdrawal FROM warisan_private.workshop_withdrawals w WHERE w.id = p_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  IF withdrawal.status = p_decision THEN RETURN 'ok'; END IF;
  IF withdrawal.status <> 'pending' THEN RETURN 'conflict'; END IF;
  IF p_decision = 'approved' AND NOT EXISTS (
    SELECT 1 FROM public.partners p JOIN public.profiles u ON u.id = p.owner_id
    WHERE p.id = withdrawal.partner_id AND p.status = 'verified' AND u.role = 'partner' AND u.account_status = 'active'
  ) THEN RETURN 'forbidden'; END IF;
  IF p_decision = 'approved' AND NOT EXISTS (
    SELECT 1 FROM warisan_private.workshop_withdrawal_totals(withdrawal.partner_id) t
    WHERE t.earned - t.approved >= withdrawal.amount_idr
  ) THEN RETURN 'insufficient'; END IF;
  UPDATE warisan_private.workshop_withdrawals SET status = p_decision, reviewer_id = p_actor,
    review_note = btrim(p_note), reviewed_at = clock_timestamp() WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    VALUES (p_actor, 'simulated_withdrawal_' || p_decision, 'workshop_withdrawal', p_id,
      jsonb_build_object('amount_idr', withdrawal.amount_idr, 'partner_id', withdrawal.partner_id, 'note', btrim(p_note)));
  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION warisan_private.lock_workshop_withdrawals(uuid),
  warisan_private.lock_workshop_withdrawals_on_refund(), warisan_private.workshop_withdrawal_totals(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.warisan_simulated_withdrawal_report(uuid),
  public.warisan_request_simulated_withdrawal(uuid,uuid,bigint),
  public.warisan_review_simulated_withdrawal(uuid,uuid,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.warisan_simulated_withdrawal_report(uuid),
  public.warisan_request_simulated_withdrawal(uuid,uuid,bigint),
  public.warisan_review_simulated_withdrawal(uuid,uuid,text,text) TO service_role;
