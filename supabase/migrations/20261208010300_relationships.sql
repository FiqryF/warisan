-- The managed Auth relationship is external to the 51 internal FKs.

ALTER TABLE public.profiles ADD CONSTRAINT profiles_auth_user_fkey
  FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE;

ALTER TABLE public.partners ADD CONSTRAINT partners_owner_id_fkey
  FOREIGN KEY (owner_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.partner_verifications ADD CONSTRAINT partner_verifications_partner_id_fkey
  FOREIGN KEY (partner_id) REFERENCES public.partners (id) ON DELETE RESTRICT;

ALTER TABLE public.partner_verifications ADD CONSTRAINT partner_verifications_reviewer_id_fkey
  FOREIGN KEY (reviewer_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.cultures ADD CONSTRAINT cultures_category_id_fkey
  FOREIGN KEY (category_id) REFERENCES public.culture_categories (id) ON DELETE RESTRICT;

ALTER TABLE public.culture_locations ADD CONSTRAINT culture_locations_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.culture_locations ADD CONSTRAINT culture_locations_source_id_fkey
  FOREIGN KEY (source_id) REFERENCES public.culture_sources (id) ON DELETE RESTRICT;

ALTER TABLE public.culture_media ADD CONSTRAINT culture_media_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.culture_sources ADD CONSTRAINT culture_sources_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.regeneration_needs ADD CONSTRAINT regeneration_needs_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.regeneration_needs ADD CONSTRAINT regeneration_needs_source_id_fkey
  FOREIGN KEY (source_id) REFERENCES public.culture_sources (id) ON DELETE RESTRICT;

ALTER TABLE public.regeneration_needs ADD CONSTRAINT regeneration_needs_location_id_fkey
  FOREIGN KEY (location_id) REFERENCES public.culture_locations (id) ON DELETE RESTRICT;

ALTER TABLE public.regeneration_needs ADD CONSTRAINT regeneration_needs_reviewed_by_fkey
  FOREIGN KEY (reviewed_by) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.courses ADD CONSTRAINT courses_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.lessons ADD CONSTRAINT lessons_course_id_fkey
  FOREIGN KEY (course_id) REFERENCES public.courses (id) ON DELETE RESTRICT;

ALTER TABLE public.quizzes ADD CONSTRAINT quizzes_lesson_id_fkey
  FOREIGN KEY (lesson_id) REFERENCES public.lessons (id) ON DELETE RESTRICT;

ALTER TABLE public.quiz_attempts ADD CONSTRAINT quiz_attempts_quiz_id_fkey
  FOREIGN KEY (quiz_id) REFERENCES public.quizzes (id) ON DELETE RESTRICT;

ALTER TABLE public.quiz_attempts ADD CONSTRAINT quiz_attempts_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.learning_progress ADD CONSTRAINT learning_progress_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.learning_progress ADD CONSTRAINT learning_progress_lesson_id_fkey
  FOREIGN KEY (lesson_id) REFERENCES public.lessons (id) ON DELETE RESTRICT;

ALTER TABLE public.programs ADD CONSTRAINT programs_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.programs ADD CONSTRAINT programs_partner_id_fkey
  FOREIGN KEY (partner_id) REFERENCES public.partners (id) ON DELETE RESTRICT;

ALTER TABLE public.program_sessions ADD CONSTRAINT program_sessions_program_id_fkey
  FOREIGN KEY (program_id) REFERENCES public.programs (id) ON DELETE RESTRICT;

ALTER TABLE public.program_mentors ADD CONSTRAINT program_mentors_program_id_fkey
  FOREIGN KEY (program_id) REFERENCES public.programs (id) ON DELETE RESTRICT;

ALTER TABLE public.program_mentors ADD CONSTRAINT program_mentors_mentor_id_fkey
  FOREIGN KEY (mentor_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.program_applications ADD CONSTRAINT program_applications_program_id_fkey
  FOREIGN KEY (program_id) REFERENCES public.programs (id) ON DELETE RESTRICT;

ALTER TABLE public.program_applications ADD CONSTRAINT program_applications_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.bookings ADD CONSTRAINT bookings_session_id_fkey
  FOREIGN KEY (session_id) REFERENCES public.program_sessions (id) ON DELETE RESTRICT;

ALTER TABLE public.bookings ADD CONSTRAINT bookings_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.program_milestones ADD CONSTRAINT program_milestones_program_id_fkey
  FOREIGN KEY (program_id) REFERENCES public.programs (id) ON DELETE RESTRICT;

ALTER TABLE public.milestone_progress ADD CONSTRAINT milestone_progress_milestone_id_fkey
  FOREIGN KEY (milestone_id) REFERENCES public.program_milestones (id) ON DELETE RESTRICT;

ALTER TABLE public.milestone_progress ADD CONSTRAINT milestone_progress_application_id_fkey
  FOREIGN KEY (application_id) REFERENCES public.program_applications (id) ON DELETE RESTRICT;

ALTER TABLE public.skill_evaluations ADD CONSTRAINT skill_evaluations_application_id_fkey
  FOREIGN KEY (application_id) REFERENCES public.program_applications (id) ON DELETE RESTRICT;

ALTER TABLE public.skill_evaluations ADD CONSTRAINT skill_evaluations_mentor_id_fkey
  FOREIGN KEY (mentor_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.portfolio_items ADD CONSTRAINT portfolio_items_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.portfolio_items ADD CONSTRAINT portfolio_items_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.skills ADD CONSTRAINT skills_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.skill_validations ADD CONSTRAINT skill_validations_evaluation_id_fkey
  FOREIGN KEY (evaluation_id) REFERENCES public.skill_evaluations (id) ON DELETE RESTRICT;

ALTER TABLE public.skill_validations ADD CONSTRAINT skill_validations_skill_id_fkey
  FOREIGN KEY (skill_id) REFERENCES public.skills (id) ON DELETE RESTRICT;

ALTER TABLE public.transactions ADD CONSTRAINT transactions_booking_id_fkey
  FOREIGN KEY (booking_id) REFERENCES public.bookings (id) ON DELETE RESTRICT;

ALTER TABLE public.reviews ADD CONSTRAINT reviews_booking_id_fkey
  FOREIGN KEY (booking_id) REFERENCES public.bookings (id) ON DELETE RESTRICT;

ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE CASCADE;

ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE CASCADE;

ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE CASCADE;

ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_course_id_fkey
  FOREIGN KEY (course_id) REFERENCES public.courses (id) ON DELETE CASCADE;

ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_program_id_fkey
  FOREIGN KEY (program_id) REFERENCES public.programs (id) ON DELETE CASCADE;

ALTER TABLE public.knowledge_sources ADD CONSTRAINT knowledge_sources_culture_id_fkey
  FOREIGN KEY (culture_id) REFERENCES public.cultures (id) ON DELETE RESTRICT;

ALTER TABLE public.knowledge_sources ADD CONSTRAINT knowledge_sources_reviewed_by_fkey
  FOREIGN KEY (reviewed_by) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.knowledge_chunks ADD CONSTRAINT knowledge_chunks_source_id_fkey
  FOREIGN KEY (source_id) REFERENCES public.knowledge_sources (id) ON DELETE CASCADE;

ALTER TABLE public.ai_request_logs ADD CONSTRAINT ai_request_logs_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.audit_logs ADD CONSTRAINT audit_logs_actor_id_fkey
  FOREIGN KEY (actor_id) REFERENCES public.profiles (id) ON DELETE SET NULL;

ALTER TABLE public.consent_records ADD CONSTRAINT consent_records_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;
