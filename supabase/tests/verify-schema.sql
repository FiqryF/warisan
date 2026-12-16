WITH app AS (
  SELECT c.oid, c.relname, c.relrowsecurity
  FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p')
), col AS (
  SELECT c.relname AS table_name, a.attname AS column_name, pg_catalog.format_type(a.atttypid,a.atttypmod) AS type,
    a.attnotnull AS required,
    CASE WHEN a.attgenerated = '' THEN pg_get_expr(d.adbin,d.adrelid) END AS default_value,
    a.attgenerated <> '' AS generated
  FROM app c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
  LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
), fks AS (
  SELECT src.relname AS child, source_col.attname AS fk, dst.relname AS parent, dest_col.attname AS pk
  FROM pg_constraint f JOIN app src ON src.oid = f.conrelid JOIN app dst ON dst.oid = f.confrelid
  JOIN pg_attribute source_col ON source_col.attrelid = src.oid AND source_col.attnum = f.conkey[1]
  JOIN pg_attribute dest_col ON dest_col.attrelid = dst.oid AND dest_col.attnum = f.confkey[1]
  WHERE f.contype = 'f' AND cardinality(f.conkey) = 1
)
SELECT current_setting('server_version') AS postgres_version,
  (SELECT count(*) FROM app) AS application_tables,
  (SELECT json_agg(relname ORDER BY relname) FROM app) AS table_names,
  (SELECT count(*) FROM fks) AS internal_relationships,
  (SELECT count(*) FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass
    AND confrelid = 'auth.users'::regclass AND contype = 'f') AS auth_relationships,
  (SELECT count(*) FROM col) AS columns,
  (SELECT json_agg(col ORDER BY table_name,column_name) FROM col) AS column_catalog,
  (SELECT json_agg(fks ORDER BY child,fk) FROM fks) AS relationship_catalog,
  (SELECT count(*) FROM pg_constraint f JOIN app c ON c.oid = f.conrelid) AS constraints,
  (SELECT count(*) FROM pg_constraint f JOIN app c ON c.oid = f.conrelid WHERE f.contype = 'p') AS primary_keys,
  (SELECT count(*) FROM pg_indexes WHERE schemaname = 'public') AS indexes,
  (SELECT count(*) FROM pg_proc WHERE pronamespace = 'warisan_private'::regnamespace) AS application_functions,
  (SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
    WHERE NOT t.tgisinternal AND (c.relnamespace = 'public'::regnamespace OR t.tgname = 'warisan_provision_profile')) AS application_triggers,
  (SELECT count(*) FROM pg_policies WHERE schemaname = 'public') AS rls_policies,
  (SELECT coalesce(bool_and(relrowsecurity), false) FROM app) AS all_rls,
  (SELECT count(*) FROM storage.buckets) AS storage_buckets,
  (SELECT json_agg(id ORDER BY id) FROM storage.buckets) AS bucket_names,
  (SELECT count(*) FROM pg_policies WHERE schemaname = 'storage' AND policyname LIKE 'warisan_%') AS storage_policies,
  (SELECT NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id IN ('culture-media-private','learning-media-private',
    'program-media-private','portfolio-media','partner-documents','payment-proofs','knowledge-documents','upload-staging') AND public)) AS private_buckets_protected,
  (SELECT atttypid = 'extensions.vector'::regtype AND atttypmod = 768 FROM pg_attribute
    WHERE attrelid = 'public.knowledge_chunks'::regclass AND attname = 'embedding') AS vector_768,
  NOT (
    has_column_privilege('authenticated','public.profiles','role','UPDATE') OR
    has_column_privilege('authenticated','public.profiles','account_status','UPDATE') OR
    has_column_privilege('anon','public.quizzes','questions','SELECT') OR
    has_column_privilege('authenticated','public.quizzes','questions','SELECT') OR
    has_column_privilege('authenticated','public.quiz_attempts','quiz_snapshot','SELECT') OR
    has_table_privilege('authenticated','public.transactions','UPDATE') OR
    has_table_privilege('authenticated','public.audit_logs','UPDATE')
  ) AS protected_privileges;
