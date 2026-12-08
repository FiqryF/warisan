-- Index declarations from the DBML.
CREATE INDEX partners_owner_id_idx ON public.partners (owner_id);
CREATE INDEX partner_verifications_partner_id_status_idx ON public.partner_verifications (partner_id, status);
CREATE INDEX cultures_category_id_status_idx ON public.cultures (category_id, status);
CREATE INDEX culture_locations_culture_id_province_idx ON public.culture_locations (culture_id, province);
CREATE INDEX culture_locations_latitude_longitude_idx ON public.culture_locations (latitude, longitude);
CREATE INDEX culture_locations_source_id_idx ON public.culture_locations (source_id);
CREATE INDEX culture_media_culture_id_idx ON public.culture_media (culture_id);
CREATE INDEX culture_sources_culture_id_idx ON public.culture_sources (culture_id);
CREATE INDEX regeneration_needs_culture_id_status_idx ON public.regeneration_needs (culture_id, status);
CREATE INDEX regeneration_needs_location_id_idx ON public.regeneration_needs (location_id);
CREATE INDEX regeneration_needs_source_id_idx ON public.regeneration_needs (source_id);
CREATE INDEX regeneration_needs_reviewed_by_idx ON public.regeneration_needs (reviewed_by);
CREATE INDEX courses_culture_id_status_idx ON public.courses (culture_id, status);
CREATE UNIQUE INDEX lessons_course_id_sort_order_uidx ON public.lessons (course_id, sort_order);
CREATE UNIQUE INDEX quizzes_lesson_id_version_uidx ON public.quizzes (lesson_id, version);
CREATE INDEX quiz_attempts_user_id_quiz_id_idx ON public.quiz_attempts (user_id, quiz_id);
CREATE INDEX quiz_attempts_quiz_id_idx ON public.quiz_attempts (quiz_id);
CREATE UNIQUE INDEX learning_progress_user_id_lesson_id_uidx ON public.learning_progress (user_id, lesson_id);
CREATE INDEX learning_progress_lesson_id_idx ON public.learning_progress (lesson_id);
CREATE INDEX programs_type_status_idx ON public.programs (type, status);
CREATE INDEX programs_partner_id_idx ON public.programs (partner_id);
CREATE INDEX programs_culture_id_idx ON public.programs (culture_id);
CREATE INDEX program_sessions_program_id_starts_at_idx ON public.program_sessions (program_id, starts_at);
CREATE INDEX program_mentors_mentor_id_idx ON public.program_mentors (mentor_id);
CREATE INDEX program_applications_program_id_status_idx ON public.program_applications (program_id, status);
CREATE INDEX program_applications_user_id_idx ON public.program_applications (user_id);
CREATE INDEX bookings_session_id_status_idx ON public.bookings (session_id, status);
CREATE INDEX bookings_user_id_created_at_idx ON public.bookings (user_id, created_at);
CREATE UNIQUE INDEX bookings_user_id_idempotency_key_uidx ON public.bookings (user_id, idempotency_key);
CREATE UNIQUE INDEX program_milestones_program_id_sort_order_uidx ON public.program_milestones (program_id, sort_order);
CREATE UNIQUE INDEX milestone_progress_milestone_id_application_id_uidx ON public.milestone_progress (milestone_id, application_id);
CREATE INDEX milestone_progress_application_id_idx ON public.milestone_progress (application_id);
CREATE INDEX skill_evaluations_application_id_idx ON public.skill_evaluations (application_id);
CREATE INDEX skill_evaluations_mentor_id_idx ON public.skill_evaluations (mentor_id);
CREATE INDEX portfolio_items_user_id_visibility_idx ON public.portfolio_items (user_id, visibility);
CREATE INDEX portfolio_items_culture_id_idx ON public.portfolio_items (culture_id);
CREATE UNIQUE INDEX skills_culture_id_name_uidx ON public.skills (culture_id, name);
CREATE UNIQUE INDEX skill_validations_evaluation_id_skill_id_uidx ON public.skill_validations (evaluation_id, skill_id);
CREATE INDEX skill_validations_skill_id_idx ON public.skill_validations (skill_id);
CREATE INDEX transactions_booking_id_status_idx ON public.transactions (booking_id, status);
CREATE UNIQUE INDEX transactions_booking_id_idempotency_key_uidx ON public.transactions (booking_id, idempotency_key);
CREATE INDEX notifications_user_id_created_at_idx ON public.notifications (user_id, created_at);
CREATE INDEX bookmarks_user_id_idx ON public.bookmarks (user_id);
CREATE INDEX bookmarks_culture_id_idx ON public.bookmarks (culture_id);
CREATE INDEX bookmarks_course_id_idx ON public.bookmarks (course_id);
CREATE INDEX bookmarks_program_id_idx ON public.bookmarks (program_id);
CREATE INDEX knowledge_sources_culture_id_status_idx ON public.knowledge_sources (culture_id, status);
CREATE INDEX knowledge_sources_reviewed_by_idx ON public.knowledge_sources (reviewed_by);
CREATE INDEX knowledge_sources_content_hash_version_idx ON public.knowledge_sources (content_hash, version);
CREATE UNIQUE INDEX knowledge_chunks_source_id_chunk_index_uidx ON public.knowledge_chunks (source_id, chunk_index);
CREATE INDEX ai_request_logs_user_id_created_at_idx ON public.ai_request_logs (user_id, created_at);
CREATE INDEX audit_logs_actor_id_created_at_idx ON public.audit_logs (actor_id, created_at);
CREATE INDEX consent_records_user_id_consent_type_granted_at_idx ON public.consent_records (user_id, consent_type, granted_at);
-- Business invariants supplement the physical baseline without changing its columns.
ALTER TABLE public.profiles
  ADD CHECK (role IN ('user', 'partner', 'admin')),
  ADD CHECK (account_status IN ('active', 'suspended', 'deactivated')),
  ADD CHECK (portfolio_visibility IN ('private', 'public'));
ALTER TABLE public.partners ADD CHECK (status IN ('pending', 'verified', 'rejected', 'suspended'));
ALTER TABLE public.partner_verifications
  ADD CHECK (status IN ('pending', 'approved', 'rejected')),
  ADD CHECK (status = 'pending' OR (reviewer_id IS NOT NULL AND reviewed_at IS NOT NULL));
ALTER TABLE public.culture_locations
  ADD CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  ADD CHECK (coordinate_precision IN ('exact', 'approximate', 'city', 'province')),
  ADD CHECK (access_level IN ('public', 'private', 'restricted'));
ALTER TABLE public.culture_media ADD CHECK (access_level IN ('public', 'private', 'restricted'));
ALTER TABLE public.culture_sources
  ADD CHECK (access_level IN ('public', 'private', 'restricted')),
  ADD CHECK (verification_status IN ('pending', 'verified', 'rejected', 'revoked'));
ALTER TABLE public.regeneration_needs
  ADD CHECK (priority_level IN ('unassessed', 'low', 'medium', 'high')),
  ADD CHECK (length(btrim(evidence)) > 0),
  ADD CHECK (status <> 'published' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL));
ALTER TABLE public.courses ADD CHECK (difficulty IN ('beginner', 'intermediate', 'advanced'));
ALTER TABLE public.lessons ADD CHECK (sort_order >= 0);
ALTER TABLE public.quizzes
  ADD CHECK (version > 0), ADD CHECK (passing_score BETWEEN 0 AND 100);
ALTER TABLE public.quiz_attempts
  ADD CHECK (quiz_version > 0), ADD CHECK (score BETWEEN 0 AND 100);
ALTER TABLE public.learning_progress
  ADD CHECK (status IN ('not_started', 'in_progress', 'completed')),
  ADD CHECK ((status = 'completed') = (completed_at IS NOT NULL));
ALTER TABLE public.programs
  ADD CHECK (type IN ('regeneration', 'experience')), ADD CHECK (capacity > 0);
ALTER TABLE public.program_sessions
  ADD CHECK (ends_at > starts_at AND capacity > 0 AND price >= 0),
  ADD CHECK (location_visibility IN ('public', 'private')),
  ADD CHECK ((latitude IS NULL AND longitude IS NULL)
    OR (latitude IS NOT NULL AND longitude IS NOT NULL AND latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180));
ALTER TABLE public.program_applications
  ADD CHECK (status IN ('submitted', 'under_review', 'accepted', 'rejected', 'in_progress', 'completed', 'withdrawn'));
ALTER TABLE public.bookings
  ADD CHECK (status IN ('pending', 'awaiting_payment', 'confirmed', 'expired', 'cancelled', 'completed', 'no_show')),
  ADD CHECK (quantity > 0 AND unit_price >= 0 AND total_price = quantity * unit_price),
  ADD CHECK (status <> 'awaiting_payment' OR (unit_price > 0 AND expires_at IS NOT NULL)),
  ADD CHECK (status <> 'pending' OR unit_price = 0 OR expires_at IS NOT NULL),
  ADD CHECK (length(btrim(idempotency_key)) > 0);
ALTER TABLE public.program_milestones ADD CHECK (sort_order >= 0);
ALTER TABLE public.milestone_progress
  ADD CHECK (status IN ('pending', 'submitted', 'approved', 'rejected')),
  ADD CHECK (status NOT IN ('approved', 'rejected') OR reviewed_at IS NOT NULL);
ALTER TABLE public.skill_evaluations
  ADD CHECK (score BETWEEN 0 AND 100),
  ADD CHECK (result IN ('competent', 'not_yet_competent'));
ALTER TABLE public.portfolio_items ADD CHECK (visibility IN ('private', 'public'));
ALTER TABLE public.skill_validations
  ADD CHECK (status IN ('valid', 'revoked')), ADD CHECK (length(btrim(level)) > 0);
ALTER TABLE public.transactions
  ADD CHECK (amount > 0),
  ADD CHECK (status IN ('pending', 'under_review', 'confirmed', 'rejected', 'refund_pending', 'refunded')),
  ADD CHECK (length(btrim(payment_method)) > 0 AND length(btrim(idempotency_key)) > 0),
  ADD CHECK (reference IS NULL OR length(btrim(reference)) > 0),
  ADD CHECK (status NOT IN ('confirmed', 'refund_pending', 'refunded') OR (paid_at IS NOT NULL AND reference IS NOT NULL));
ALTER TABLE public.reviews
  ADD CHECK (rating BETWEEN 1 AND 5), ADD CHECK (status IN ('pending', 'published', 'rejected', 'archived'));
ALTER TABLE public.bookmarks ADD CHECK (num_nonnulls(culture_id, course_id, program_id) = 1);
ALTER TABLE public.knowledge_sources
  ADD CHECK (access_level IN ('public', 'private', 'restricted')),
  ADD CHECK (verification_status IN ('pending', 'verified', 'rejected', 'revoked')),
  ADD CHECK (status <> 'published' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  ADD CHECK (content_hash ~ '^[0-9a-fA-F]{64}$' AND version > 0);
ALTER TABLE public.knowledge_chunks ADD CHECK (chunk_index >= 0 AND token_count > 0);
ALTER TABLE public.ai_request_logs
  ADD CHECK (status IN ('processing', 'completed', 'insufficient_context', 'out_of_scope', 'partial', 'failed', 'rate_limited')),
  ADD CHECK (provider IN ('gemini', 'mistral')),
  ADD CHECK (input_tokens >= 0 AND output_tokens BETWEEN 0 AND 1200 AND embedding_tokens >= 0 AND latency_ms >= 0),
  ADD CHECK (feedback_rating BETWEEN 1 AND 5);
ALTER TABLE public.consent_records
  ADD CHECK (length(btrim(consent_type)) > 0 AND length(btrim(policy_version)) > 0),
  ADD CHECK (revoked_at >= granted_at);

DO $$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['cultures','culture_locations','culture_media',
    'regeneration_needs','courses','lessons','quizzes','programs','knowledge_sources']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ADD CHECK (status IN (%L,%L,%L,%L,%L))',
      relation, 'draft', 'pending_review', 'published', 'rejected', 'archived');
  END LOOP;
END $$;

CREATE UNIQUE INDEX program_applications_active_uidx
  ON public.program_applications (program_id, user_id)
  WHERE status IN ('submitted', 'under_review', 'accepted', 'in_progress');
CREATE UNIQUE INDEX bookmarks_culture_uidx ON public.bookmarks (user_id, culture_id) WHERE culture_id IS NOT NULL;
CREATE UNIQUE INDEX bookmarks_course_uidx ON public.bookmarks (user_id, course_id) WHERE course_id IS NOT NULL;
CREATE UNIQUE INDEX bookmarks_program_uidx ON public.bookmarks (user_id, program_id) WHERE program_id IS NOT NULL;
CREATE UNIQUE INDEX transactions_booking_paid_uidx ON public.transactions (booking_id)
  WHERE status IN ('confirmed', 'refund_pending', 'refunded');
CREATE UNIQUE INDEX transactions_method_reference_uidx ON public.transactions (payment_method, reference) WHERE reference IS NOT NULL;
CREATE INDEX partner_verifications_reviewer_idx ON public.partner_verifications (reviewer_id);
CREATE INDEX notifications_unread_idx ON public.notifications (user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX bookings_expiring_idx ON public.bookings (expires_at) WHERE status IN ('pending', 'awaiting_payment');
CREATE INDEX cultures_published_idx ON public.cultures (created_at DESC, id) WHERE status = 'published';
CREATE INDEX cultures_search_idx ON public.cultures USING gin (to_tsvector('simple'::regconfig, name || ' ' || description));
CREATE INDEX knowledge_chunks_search_idx ON public.knowledge_chunks USING gin (search_vector);

