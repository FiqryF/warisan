CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

DO $$ BEGIN
  IF pg_catalog.to_regtype('extensions.vector') IS NULL THEN
    RAISE EXCEPTION 'vector must be installed in the extensions schema';
  END IF;
END $$;
