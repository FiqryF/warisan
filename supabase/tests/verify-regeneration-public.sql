BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $test$
DECLARE
  category uuid := 'f7610000-0000-4000-a000-000000000001';
  culture uuid := 'f7610000-0000-4000-a000-000000000002';
  source uuid := 'f7610000-0000-4000-a000-000000000003';
  location uuid := 'f7610000-0000-4000-a000-000000000004';
  assessment uuid := 'f7610000-0000-4000-a000-000000000005';
  reviewer uuid;
  actor text;
BEGIN
  SELECT id INTO STRICT reviewer FROM public.profiles
    WHERE role = 'admin' AND account_status = 'active' ORDER BY id LIMIT 1;

  INSERT INTO public.culture_categories (id, slug, name)
    VALUES (category, 'phase-76-regeneration-summary-fixture', 'Fixture QA regenerasi');
  INSERT INTO public.cultures (id, category_id, slug, name, description)
    VALUES (culture, category, 'phase-76-regeneration-summary-fixture', 'Fixture QA regenerasi', 'Data sintetis dalam transaksi rollback.');
  INSERT INTO public.culture_sources (id, culture_id, title, publisher, source_url, verification_status, access_level)
    VALUES (source, culture, 'Sumber sintetis', 'Penerbit sintetis', 'https://example.invalid/reference', 'verified', 'public');
  INSERT INTO public.culture_locations (id, culture_id, source_id, location_name, location_type, province, latitude, longitude, coordinate_precision, access_level)
    VALUES (location, culture, source, 'Lokasi sintetis', 'representative', 'Fixture', 0, 100, 'approximate', 'public');
  INSERT INTO public.regeneration_needs (id, culture_id, source_id, location_id, priority_level, evidence, reviewed_by, reviewed_at)
    VALUES (assessment, culture, source, location, 'medium', 'Bukti privat sintetis.', reviewer, now());

  UPDATE public.cultures SET status='pending_review' WHERE id=culture;
  UPDATE public.cultures SET status='published' WHERE id=culture;
  UPDATE public.culture_locations SET status='pending_review' WHERE id=location;
  UPDATE public.culture_locations SET status='published' WHERE id=location;
  UPDATE public.regeneration_needs SET status='pending_review' WHERE id=assessment;

  BEGIN
    UPDATE public.regeneration_needs SET status='published' WHERE id=assessment;
    RAISE EXCEPTION 'Publication unexpectedly allowed without a summary';
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM NOT LIKE '%requires a matching reviewed public summary%' THEN RAISE; END IF;
  END;

  INSERT INTO public.regeneration_public_summaries (
    assessment_id, source_id, scope, reason, period_start, period_end, source_reference,
    transmission, successors, barriers, transmission_evidence, successors_evidence, barriers_evidence, community_input
  ) VALUES (
    assessment, source, 'Komunitas uji', 'Alasan publik sintetis.', current_date - 30, current_date - 1, 'Bagian 1',
    2, 2, 1, 'Bukti pewarisan privat', 'Bukti penerus privat', 'Bukti hambatan privat', 'Masukan privat sintetis'
  );

  UPDATE public.regeneration_needs SET status='published' WHERE id=assessment;
  FOREACH actor IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    EXECUTE format('SET LOCAL ROLE %I', actor);
    IF NOT EXISTS (SELECT 1 FROM public.regeneration_needs WHERE id=assessment AND priority_level='medium')
       OR NOT EXISTS (SELECT 1 FROM public.regeneration_public_summaries WHERE assessment_id=assessment AND reason='Alasan publik sintetis.')
       OR has_column_privilege(current_user, 'public.regeneration_public_summaries', 'transmission', 'SELECT')
       OR has_column_privilege(current_user, 'public.regeneration_public_summaries', 'community_input', 'SELECT')
       OR has_column_privilege(current_user, 'public.regeneration_needs', 'evidence', 'SELECT') THEN
      RAISE EXCEPTION 'Unexpected regeneration grants or visibility for %', actor;
    END IF;
    RESET ROLE;
  END LOOP;
  UPDATE public.culture_sources SET access_level='private' WHERE id=source;
  SET LOCAL ROLE anon;
  IF EXISTS (SELECT 1 FROM public.regeneration_public_summaries WHERE assessment_id=assessment)
     OR EXISTS (SELECT 1 FROM public.regeneration_needs WHERE id=assessment) THEN
    RAISE EXCEPTION 'Assessment remained public after the source became private';
  END IF;
  RESET ROLE;
END
$test$;

ROLLBACK;

SELECT
  NOT EXISTS (SELECT 1 FROM public.culture_categories WHERE slug='phase-76-regeneration-summary-fixture')
  AND NOT EXISTS (SELECT 1 FROM public.regeneration_needs WHERE id='f7610000-0000-4000-a000-000000000005')
  AND NOT EXISTS (SELECT 1 FROM public.regeneration_public_summaries WHERE assessment_id='f7610000-0000-4000-a000-000000000005')
  AS fixture_removed;
