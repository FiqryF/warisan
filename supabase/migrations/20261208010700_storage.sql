-- Names follow the Phase 7.2 brief. Limits use decimal MB as documented.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('avatars-public','avatars-public',true,2000000,ARRAY['image/jpeg','image/png','image/webp']),
  ('culture-media-public','culture-media-public',true,5000000,ARRAY['image/jpeg','image/png','image/webp']),
  ('culture-media-private','culture-media-private',false,5000000,ARRAY['image/jpeg','image/png','image/webp']),
  ('learning-media-public','learning-media-public',true,50000000,ARRAY['image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','video/mp4','video/webm']),
  ('learning-media-private','learning-media-private',false,50000000,ARRAY['image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','video/mp4','video/webm']),
  ('program-media-public','program-media-public',true,50000000,ARRAY['image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','video/mp4','video/webm']),
  ('program-media-private','program-media-private',false,50000000,ARRAY['image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','video/mp4','video/webm']),
  ('portfolio-media','portfolio-media',false,10000000,ARRAY['image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','application/pdf']),
  ('partner-documents','partner-documents',false,5000000,ARRAY['application/pdf','image/jpeg','image/png']),
  ('payment-proofs','payment-proofs',false,5000000,ARRAY['application/pdf','image/jpeg','image/png']),
  ('knowledge-documents','knowledge-documents',false,20000000,ARRAY['application/pdf','text/plain']),
  ('upload-staging','upload-staging',false,50000000,
    ARRAY['image/jpeg','image/png','image/webp','audio/mpeg','audio/ogg','video/mp4','video/webm','application/pdf','text/plain']);

CREATE FUNCTION warisan_private.storage_owner_id(object_name text) RETURNS uuid
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE WHEN object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9_-]+([.][A-Za-z0-9_-]+)?$'
    THEN split_part(object_name, '/', 1)::uuid END
$$;
REVOKE ALL ON FUNCTION warisan_private.storage_owner_id(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warisan_private.storage_owner_id(text) TO authenticated;

-- Public HTTP object URLs bypass SELECT policies. Only validated server
-- promotion may publish objects to public buckets; object listing stays denied.
CREATE POLICY warisan_staging_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'upload-staging' AND (SELECT warisan_private.is_active())
    AND warisan_private.storage_owner_id(name) = (SELECT auth.uid())
    AND owner_id = (SELECT auth.uid())::text);
CREATE POLICY warisan_staging_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'upload-staging' AND (SELECT warisan_private.is_active())
    AND warisan_private.storage_owner_id(name) = (SELECT auth.uid())
    AND owner_id = (SELECT auth.uid())::text);
CREATE POLICY warisan_staging_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'upload-staging' AND (SELECT warisan_private.is_active())
    AND warisan_private.storage_owner_id(name) = (SELECT auth.uid())
    AND owner_id = (SELECT auth.uid())::text);
CREATE POLICY warisan_portfolio_owner_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'portfolio-media' AND (SELECT warisan_private.is_active())
    AND warisan_private.storage_owner_id(name) = (SELECT auth.uid()));
CREATE POLICY warisan_partner_document_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'partner-documents' AND (warisan_private.my_partner_application(warisan_private.storage_owner_id(name))
    OR (SELECT warisan_private.is_admin())));
CREATE POLICY warisan_payment_proof_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'payment-proofs' AND warisan_private.can_read_booking(warisan_private.storage_owner_id(name)));
CREATE POLICY warisan_program_media_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'program-media-private' AND (warisan_private.my_program(warisan_private.storage_owner_id(name))
    OR (SELECT warisan_private.is_admin())));
CREATE POLICY warisan_private_content_review ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('culture-media-private','learning-media-private','knowledge-documents')
    AND (SELECT warisan_private.is_admin()));

