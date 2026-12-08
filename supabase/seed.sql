-- Opt-in, development-only examples. All content below is intentionally fictional.
-- Run within a transaction; ROLLBACK during disposable verification.
INSERT INTO public.culture_categories (id,name,slug)
VALUES ('7a200000-0000-4000-8000-000000000001','Kategori sintetis Phase 7.2','fixture-p72-category');
INSERT INTO public.cultures (id,category_id,name,slug,description)
VALUES ('7a200000-0000-4000-8000-000000000002','7a200000-0000-4000-8000-000000000001',
  'Budaya sintetis Phase 7.2','fixture-p72-culture','Data pengujian fiktif, bukan dokumentasi budaya.');
UPDATE public.cultures SET status = 'pending_review' WHERE id = '7a200000-0000-4000-8000-000000000002';
UPDATE public.cultures SET status = 'published' WHERE id = '7a200000-0000-4000-8000-000000000002';
INSERT INTO public.cultures (id,category_id,name,slug,description)
VALUES ('7a200000-0000-4000-8000-000000000003','7a200000-0000-4000-8000-000000000001',
  'Draf sintetis Phase 7.2','fixture-p72-draft','Draf fiktif untuk verifikasi RLS.');
