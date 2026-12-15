BEGIN;
-- Seluruh catatan sintetis berada dalam transaksi ini dan dihapus melalui ROLLBACK.
INSERT INTO public.culture_categories (id, slug, name)
VALUES ('f7600000-0000-4000-a000-000000000001', 'phase-76-isolated-draft-check', 'Fixture QA sementara');
INSERT INTO public.cultures (id, category_id, slug, name, description)
VALUES ('f7600000-0000-4000-a000-000000000002', 'f7600000-0000-4000-a000-000000000001', 'phase-76-isolated-draft-check', 'Fixture QA draft', 'Data sintetis pengujian RLS');
INSERT INTO public.culture_sources (id, culture_id, title, verification_status, access_level)
VALUES ('f7600000-0000-4000-a000-000000000003', 'f7600000-0000-4000-a000-000000000002', 'Fixture sumber privat', 'verified', 'private');
INSERT INTO public.culture_locations (id, culture_id, source_id, location_name, location_type, province, latitude, longitude, coordinate_precision)
VALUES ('f7600000-0000-4000-a000-000000000004', 'f7600000-0000-4000-a000-000000000002', 'f7600000-0000-4000-a000-000000000003', 'Fixture lokasi privat', 'representative', 'Fixture', 0, 100, 'approximate');
INSERT INTO public.regeneration_needs (id, culture_id, source_id, location_id, priority_level, evidence)
VALUES ('f7600000-0000-4000-a000-000000000005', 'f7600000-0000-4000-a000-000000000002', 'f7600000-0000-4000-a000-000000000003', 'f7600000-0000-4000-a000-000000000004', 'high', 'Bukti sintetis dalam transaksi rollback.');

DO $test$
DECLARE
  actor text;
BEGIN
  FOREACH actor IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    EXECUTE format('SET LOCAL ROLE %I', actor);
    IF EXISTS (SELECT id FROM public.culture_categories WHERE id = 'f7600000-0000-4000-a000-000000000001')
       OR EXISTS (SELECT id FROM public.cultures WHERE id = 'f7600000-0000-4000-a000-000000000002')
       OR EXISTS (SELECT id FROM public.culture_sources WHERE id = 'f7600000-0000-4000-a000-000000000003')
       OR EXISTS (SELECT id FROM public.culture_locations WHERE id = 'f7600000-0000-4000-a000-000000000004')
       OR EXISTS (SELECT id FROM public.regeneration_needs WHERE id = 'f7600000-0000-4000-a000-000000000005')
       OR NOT EXISTS (SELECT id FROM public.cultures WHERE slug = 'borobudur' AND status = 'published')
       OR has_column_privilege(current_user, 'public.regeneration_needs', 'evidence', 'SELECT')
       OR has_column_privilege(current_user, 'public.regeneration_needs', 'assessment_notes', 'SELECT')
       OR has_column_privilege(current_user, 'public.regeneration_needs', 'source_id', 'SELECT') THEN
      RAISE EXCEPTION 'Unexpected cultural visibility for %', actor;
    END IF;
    RESET ROLE;
  END LOOP;
END
$test$;

ROLLBACK;

SELECT
  NOT EXISTS (SELECT 1 FROM public.culture_categories WHERE id = 'f7600000-0000-4000-a000-000000000001')
  AND NOT EXISTS (SELECT 1 FROM public.cultures WHERE id = 'f7600000-0000-4000-a000-000000000002')
  AND NOT EXISTS (SELECT 1 FROM public.culture_sources WHERE id = 'f7600000-0000-4000-a000-000000000003')
  AND NOT EXISTS (SELECT 1 FROM public.culture_locations WHERE id = 'f7600000-0000-4000-a000-000000000004')
  AND NOT EXISTS (SELECT 1 FROM public.regeneration_needs WHERE id = 'f7600000-0000-4000-a000-000000000005') AS fixture_removed;
