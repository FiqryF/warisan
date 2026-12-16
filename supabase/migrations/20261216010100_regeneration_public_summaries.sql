CREATE TABLE public.regeneration_public_summaries (
  assessment_id uuid PRIMARY KEY REFERENCES public.regeneration_needs(id) ON DELETE RESTRICT,
  source_id uuid NOT NULL REFERENCES public.culture_sources(id) ON DELETE RESTRICT,
  scope text NOT NULL CHECK (length(btrim(scope)) BETWEEN 1 AND 300),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 1000),
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  source_date date,
  source_reference text NOT NULL CHECK (length(btrim(source_reference)) BETWEEN 1 AND 300),
  transmission smallint NOT NULL CHECK (transmission BETWEEN 0 AND 3),
  successors smallint NOT NULL CHECK (successors BETWEEN 0 AND 3),
  barriers smallint NOT NULL CHECK (barriers BETWEEN 0 AND 3),
  transmission_evidence text NOT NULL CHECK (length(btrim(transmission_evidence)) > 0),
  successors_evidence text NOT NULL CHECK (length(btrim(successors_evidence)) > 0),
  barriers_evidence text NOT NULL CHECK (length(btrim(barriers_evidence)) > 0),
  community_input text NOT NULL CHECK (length(btrim(community_input)) > 0),
  method_version text NOT NULL DEFAULT '1.0' CHECK (method_version = '1.0'),
  priority_level text GENERATED ALWAYS AS (
    CASE
      WHEN 40 * transmission + 35 * successors + 25 * barriers >= 195 THEN 'high'
      WHEN 40 * transmission + 35 * successors + 25 * barriers >= 105 THEN 'medium'
      ELSE 'low'
    END
  ) STORED
);
CREATE INDEX regeneration_public_summaries_source_idx
  ON public.regeneration_public_summaries(source_id);
ALTER TABLE public.regeneration_public_summaries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.regeneration_public_summaries FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT (assessment_id, source_id, scope, reason, period_start, period_end,
  source_date, source_reference, method_version)
  ON public.regeneration_public_summaries TO anon, authenticated;

CREATE FUNCTION warisan_private.can_publish_regeneration_summary(
  assessment uuid, source uuid, culture uuid, priority text, reviewed timestamptz
) RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT reviewed IS NOT NULL AND reviewed <= statement_timestamp() AND EXISTS (
    SELECT 1
    FROM public.regeneration_public_summaries AS s
    JOIN public.culture_sources AS cs ON cs.id = s.source_id
    WHERE s.assessment_id = assessment AND s.source_id = source
      AND s.priority_level = priority
      AND s.period_end <= (reviewed AT TIME ZONE 'UTC')::date
      AND (s.source_date IS NULL OR s.source_date <= (reviewed AT TIME ZONE 'UTC')::date)
      AND cs.culture_id = culture AND cs.verification_status = 'verified'
      AND cs.access_level = 'public' AND length(btrim(cs.publisher)) > 0
      AND cs.source_url ~* '^https?://[^[:space:]/@?#]+([/?#][^[:space:]]*)?$'
  )
$$;

CREATE FUNCTION warisan_private.regeneration_summary_is_public(assessment uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.regeneration_needs AS n
    JOIN public.cultures AS c ON c.id = n.culture_id
    WHERE n.id = assessment AND n.status = 'published' AND c.status = 'published'
      AND (n.location_id IS NULL OR EXISTS (
        SELECT 1 FROM public.culture_locations AS l
        WHERE l.id = n.location_id AND l.culture_id = c.id
          AND l.status = 'published' AND l.access_level = 'public'
      ))
      AND warisan_private.can_publish_regeneration_summary(
        n.id, n.source_id, n.culture_id, n.priority_level, n.reviewed_at
      )
  )
$$;
GRANT EXECUTE ON FUNCTION warisan_private.regeneration_summary_is_public(uuid)
  TO anon, authenticated;

ALTER POLICY public_assessment ON public.regeneration_needs
  USING (warisan_private.regeneration_summary_is_public(id));
CREATE POLICY public_regeneration_summary ON public.regeneration_public_summaries
  FOR SELECT TO anon, authenticated
  USING (warisan_private.regeneration_summary_is_public(assessment_id));

CREATE FUNCTION warisan_private.check_regeneration_summary_on_publish()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status = 'published' AND NOT warisan_private.can_publish_regeneration_summary(
    NEW.id, NEW.source_id, NEW.culture_id, NEW.priority_level, NEW.reviewed_at
  ) THEN
    RAISE EXCEPTION 'Publishing a regeneration assessment requires a matching reviewed public summary'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER check_regeneration_summary_on_publish
  BEFORE UPDATE OF status, source_id, culture_id, priority_level, reviewed_at
  ON public.regeneration_needs
  FOR EACH ROW EXECUTE FUNCTION warisan_private.check_regeneration_summary_on_publish();

CREATE FUNCTION warisan_private.lock_published_regeneration_summary()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  parent_id uuid;
  parent_status text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.assessment_id <> OLD.assessment_id THEN
    RAISE EXCEPTION 'The summary assessment cannot be changed' USING ERRCODE = '23514';
  END IF;
  parent_id := CASE WHEN TG_OP = 'INSERT' THEN NEW.assessment_id ELSE OLD.assessment_id END;
  SELECT status INTO parent_status FROM public.regeneration_needs
    WHERE id = parent_id FOR UPDATE;
  IF parent_status IN ('published', 'archived') THEN
    RAISE EXCEPTION 'Create a new assessment revision to change a published summary'
      USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER lock_published_regeneration_summary
  BEFORE INSERT OR UPDATE OR DELETE ON public.regeneration_public_summaries
  FOR EACH ROW EXECUTE FUNCTION warisan_private.lock_published_regeneration_summary();
