SELECT current_setting('server_version') AS postgres_version,
  (SELECT json_agg(extname ORDER BY extname) FROM pg_extension) AS installed_extensions,
  (SELECT json_agg(name ORDER BY name) FROM pg_available_extensions
    WHERE name IN ('vector','pgcrypto','pgtap')) AS available_extensions,
  (SELECT json_agg(schemaname || '.' || tablename ORDER BY schemaname,tablename)
    FROM pg_tables WHERE schemaname IN ('public','warisan_private')) AS application_tables,
  (SELECT count(*) FROM auth.users) AS auth_user_count,
  (SELECT json_agg(id ORDER BY id) FROM storage.buckets) AS buckets,
  (SELECT count(*) FROM storage.objects) AS storage_object_count,
  to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS has_history;
