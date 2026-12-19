-- Phase 7.11: Cultural AI Assistant (RAG Hybrid Search, Atomic Quota & Idempotent Chunk Ingestion RPCs)
-- Minimal additive RPC-only migration: 0 new tables, 0 column changes, 0 RLS policy changes.
-- All functions are strictly SECURITY DEFINER with fixed search_path and executable ONLY by service_role.

-- 1. Service-role wrapper around warisan_private.start_ai_request (5/min, 30/day UTC, 1 concurrent in-flight 30s).
CREATE OR REPLACE FUNCTION public.warisan_start_ai_request(
  p_actor uuid,
  p_request_id uuid,
  p_provider text,
  p_model text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN warisan_private.start_ai_request(p_actor, p_request_id, p_provider, p_model);
END;
$$;

-- 2. Server-authoritative AI quota reader for GET /api/v1/ai/usage and post-request quota responses.
CREATE OR REPLACE FUNCTION public.warisan_read_ai_quota(
  p_actor uuid
) RETURNS TABLE (
  minute_used integer,
  minute_limit integer,
  day_used integer,
  day_limit integer,
  in_flight integer,
  concurrent_limit integer,
  reset_day_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    (
      SELECT count(*)::integer
      FROM public.ai_request_logs l
      WHERE l.user_id = p_actor
        AND l.status <> 'rate_limited'
        AND l.created_at >= clock_timestamp() - interval '1 minute'
    ) AS minute_used,
    5 AS minute_limit,
    (
      SELECT count(*)::integer
      FROM public.ai_request_logs l
      WHERE l.user_id = p_actor
        AND l.status <> 'rate_limited'
        AND l.created_at >= date_trunc('day', clock_timestamp(), 'UTC')
    ) AS day_used,
    30 AS day_limit,
    (
      SELECT count(*)::integer
      FROM public.ai_request_logs l
      WHERE l.user_id = p_actor
        AND l.status = 'processing'
        AND l.created_at >= clock_timestamp() - interval '30 seconds'
    ) AS in_flight,
    1 AS concurrent_limit,
    date_trunc('day', clock_timestamp(), 'UTC') + interval '1 day' AS reset_day_at;
$$;

-- 3. Atomic, idempotent chunk replacement for a knowledge_source with exact PostgreSQL tsvector and vector(768).
CREATE OR REPLACE FUNCTION public.warisan_replace_knowledge_chunks(
  p_source_id uuid,
  p_chunks jsonb
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  inserted_count integer := 0;
BEGIN
  IF p_source_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.knowledge_sources WHERE id = p_source_id
  ) THEN
    RAISE EXCEPTION 'Knowledge source not found' USING ERRCODE = '23503';
  END IF;

  IF p_chunks IS NULL OR jsonb_typeof(p_chunks) <> 'array' THEN
    RAISE EXCEPTION 'Chunks payload must be a JSON array' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.knowledge_chunks WHERE source_id = p_source_id;

  INSERT INTO public.knowledge_chunks (
    source_id,
    content,
    chunk_index,
    embedding,
    embedding_model,
    search_vector,
    token_count,
    metadata
  )
  SELECT
    p_source_id,
    item ->> 'content',
    (item ->> 'chunk_index')::integer,
    (item ->> 'embedding')::extensions.vector(768),
    item ->> 'embedding_model',
    pg_catalog.to_tsvector(
      'simple'::regconfig,
      coalesce(item ->> 'search_text', item ->> 'content', '')
    ),
    greatest(1, (item ->> 'token_count')::integer),
    coalesce(item -> 'metadata', '{}'::jsonb)
  FROM jsonb_array_elements(p_chunks) AS item;

  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count;
END;
$$;

-- 4. Read-only Hybrid Search (pgvector cosine similarity + PostgreSQL FTS 'simple') over approved public sources ONLY.
--    Security filter (status='published', access_level='public', verification_status='verified', ai_allowed=true)
--    is strictly applied BEFORE candidate ranking.
CREATE OR REPLACE FUNCTION public.warisan_hybrid_search_knowledge(
  p_query_text text,
  p_query_embedding extensions.vector(768),
  p_semantic_limit integer DEFAULT 20,
  p_keyword_limit integer DEFAULT 20,
  p_culture_id uuid DEFAULT NULL
) RETURNS TABLE (
  chunk_id uuid,
  source_id uuid,
  source_title varchar(255),
  publisher varchar(255),
  source_url text,
  source_type varchar(30),
  culture_id uuid,
  chunk_index integer,
  content text,
  token_count integer,
  metadata jsonb,
  semantic_rank integer,
  semantic_score double precision,
  keyword_rank integer,
  keyword_score double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH eligible_chunks AS (
    SELECT
      kc.id AS chunk_id,
      ks.id AS source_id,
      ks.title AS source_title,
      ks.publisher,
      ks.source_url,
      ks.source_type,
      ks.culture_id,
      kc.chunk_index,
      kc.content,
      kc.token_count,
      kc.metadata,
      kc.embedding,
      kc.search_vector
    FROM public.knowledge_chunks kc
    JOIN public.knowledge_sources ks ON ks.id = kc.source_id
    WHERE ks.status = 'published'
      AND ks.access_level = 'public'
      AND ks.verification_status = 'verified'
      AND coalesce(ks.rights_metadata -> 'ai_allowed', 'false'::jsonb) = 'true'::jsonb
  ),
  semantic_candidates AS (
    SELECT
      ec.chunk_id,
      row_number() OVER (
        ORDER BY (ec.embedding OPERATOR(extensions.<=>) p_query_embedding) ASC, ec.chunk_id ASC
      )::integer AS semantic_rank,
      (1.0 - (ec.embedding OPERATOR(extensions.<=>) p_query_embedding))::double precision AS semantic_score
    FROM eligible_chunks ec
    WHERE p_query_embedding IS NOT NULL
    ORDER BY (ec.embedding OPERATOR(extensions.<=>) p_query_embedding) ASC, ec.chunk_id ASC
    LIMIT least(greatest(coalesce(p_semantic_limit, 20), 1), 20)
  ),
  cleaned_tokens AS (
    SELECT string_agg(token, ' | ') AS or_query
    FROM (
      SELECT DISTINCT lower(tok) AS token
      FROM regexp_split_to_table(
        regexp_replace(coalesce(p_query_text, ''), '[^a-zA-Z0-9\s-]', ' ', 'g'),
        '\s+'
      ) AS tok
      WHERE length(tok) >= 3
        AND lower(tok) NOT IN (
          'apa','yang','dari','dan','untuk','dengan','bagaimana','dimana','kapan','siapa',
          'bisa','saya','kamu','anda','adalah','itu','ini','ada','tidak','atau','dalam',
          'tentang','seputar','jelaskan','tolong','apakah','mengapa','kenapa','pada','oleh',
          'saja','cara','mulai','saat','akan','sudah','belum','juga','bukan','lebih'
        )
      LIMIT 12
    ) t
  ),
  parsed_tsq AS (
    SELECT
      CASE
        WHEN nullif(btrim(coalesce(p_query_text, '')), '') IS NULL THEN NULL::tsquery
        WHEN nullif((SELECT or_query FROM cleaned_tokens), '') IS NOT NULL THEN
          pg_catalog.websearch_to_tsquery('simple'::regconfig, p_query_text)
            || pg_catalog.to_tsquery('simple'::regconfig, (SELECT or_query FROM cleaned_tokens))
        ELSE
          pg_catalog.websearch_to_tsquery('simple'::regconfig, p_query_text)
      END AS tsq
  ),
  keyword_candidates AS (
    SELECT
      ec.chunk_id,
      row_number() OVER (
        ORDER BY pg_catalog.ts_rank_cd(ec.search_vector, q.tsq) DESC, ec.chunk_id ASC
      )::integer AS keyword_rank,
      pg_catalog.ts_rank_cd(ec.search_vector, q.tsq)::double precision AS keyword_score
    FROM eligible_chunks ec
    CROSS JOIN parsed_tsq q
    WHERE q.tsq IS NOT NULL
      AND ec.search_vector @@ q.tsq
    ORDER BY pg_catalog.ts_rank_cd(ec.search_vector, q.tsq) DESC, ec.chunk_id ASC
    LIMIT least(greatest(coalesce(p_keyword_limit, 20), 1), 20)
  ),
  combined_ids AS (
    SELECT chunk_id FROM semantic_candidates
    UNION
    SELECT chunk_id FROM keyword_candidates
  )
  SELECT
    ec.chunk_id,
    ec.source_id,
    ec.source_title,
    ec.publisher,
    ec.source_url,
    ec.source_type,
    ec.culture_id,
    ec.chunk_index,
    ec.content,
    ec.token_count,
    ec.metadata,
    sc.semantic_rank,
    sc.semantic_score,
    kc.keyword_rank,
    kc.keyword_score
  FROM combined_ids ci
  JOIN eligible_chunks ec ON ec.chunk_id = ci.chunk_id
  LEFT JOIN semantic_candidates sc ON sc.chunk_id = ci.chunk_id
  LEFT JOIN keyword_candidates kc ON kc.chunk_id = ci.chunk_id
  ORDER BY
    CASE WHEN p_culture_id IS NOT NULL AND ec.culture_id = p_culture_id THEN 0 ELSE 1 END,
    coalesce(sc.semantic_rank, 999),
    coalesce(kc.keyword_rank, 999);
$$;

-- Enforce least privilege: deny PUBLIC, anon, authenticated; allow ONLY service_role.
REVOKE ALL ON FUNCTION public.warisan_start_ai_request(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.warisan_read_ai_quota(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.warisan_replace_knowledge_chunks(uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.warisan_hybrid_search_knowledge(text, extensions.vector, integer, integer, uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.warisan_start_ai_request(uuid, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_read_ai_quota(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_replace_knowledge_chunks(uuid, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.warisan_hybrid_search_knowledge(text, extensions.vector, integer, integer, uuid) TO service_role;
