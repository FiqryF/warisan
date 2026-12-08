-- Browser roles start with no inherited table privileges from the baseline migration.
CREATE FUNCTION warisan_private.my_partner_application(partner uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT warisan_private.is_active() AND EXISTS (
    SELECT 1 FROM public.partners WHERE id = partner AND owner_id = auth.uid()
  )
$$;
REVOKE ALL ON FUNCTION warisan_private.my_partner_application(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION warisan_private.my_partner_application(uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION warisan_private.is_active(), warisan_private.is_admin(),
  warisan_private.my_verified_partner(uuid), warisan_private.my_program(uuid),
  warisan_private.my_mentoring(uuid), warisan_private.can_read_application(uuid),
  warisan_private.my_mentored_application(uuid), warisan_private.can_read_booking(uuid),
  warisan_private.my_completed_booking(uuid), warisan_private.my_evaluation(uuid) TO authenticated;

-- Profile and partner verification fields are explicitly projected.
GRANT SELECT (id, full_name, avatar_path, bio, portfolio_visibility, privacy_settings, created_at, updated_at),
  UPDATE (full_name, avatar_path, bio, portfolio_visibility, privacy_settings) ON public.profiles TO authenticated;
CREATE POLICY own_profile_read ON public.profiles FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND id = (SELECT auth.uid()));
CREATE POLICY own_profile_edit ON public.profiles FOR UPDATE TO authenticated
  USING ((SELECT warisan_private.is_active()) AND id = (SELECT auth.uid()));

GRANT SELECT (id, name, type, description, status) ON public.partners TO anon, authenticated;
GRANT INSERT (owner_id, name, type, description, contact_info),
  UPDATE (name, type, description, contact_info) ON public.partners TO authenticated;
CREATE POLICY verified_partner_profile ON public.partners FOR SELECT TO anon, authenticated USING (status = 'verified');
CREATE POLICY own_partner_read ON public.partners FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND owner_id = (SELECT auth.uid()));
CREATE POLICY partner_apply ON public.partners FOR INSERT TO authenticated
  WITH CHECK ((SELECT warisan_private.is_active()) AND owner_id = (SELECT auth.uid()) AND status = 'pending');
CREATE POLICY own_partner_edit ON public.partners FOR UPDATE TO authenticated
  USING (warisan_private.my_verified_partner(id));

GRANT SELECT (id, partner_id, status, reviewed_at, created_at, updated_at) ON public.partner_verifications TO authenticated;
CREATE POLICY own_verification ON public.partner_verifications FOR SELECT TO authenticated
  USING (warisan_private.my_partner_application(partner_id));
CREATE POLICY admin_verifications ON public.partner_verifications FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_admin()));

-- Publishing coordinates requires reviewed evidence and an explicit public
-- access level. Restricted or generalized coordinates are curated by editors.
GRANT SELECT ON public.culture_categories, public.cultures, public.courses, public.lessons TO anon, authenticated;
GRANT SELECT (id,culture_id,location_name,location_type,province,city,latitude,longitude,coordinate_precision,status)
  ON public.culture_locations TO anon, authenticated;
GRANT SELECT (id,culture_id,media_type,storage_path,caption,attribution,status)
  ON public.culture_media TO anon, authenticated;
GRANT SELECT (id,culture_id,title,publisher,source_url,verification_status)
  ON public.culture_sources TO anon, authenticated;
GRANT SELECT (id,culture_id,location_id,priority_level,status,reviewed_at)
  ON public.regeneration_needs TO anon, authenticated;
CREATE POLICY public_categories ON public.culture_categories FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.cultures c WHERE c.category_id = culture_categories.id AND c.status = 'published'));
CREATE POLICY public_cultures ON public.cultures FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY public_location ON public.culture_locations FOR SELECT TO anon, authenticated
  USING (status = 'published' AND access_level = 'public'
    AND EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published'));
CREATE POLICY public_culture_media ON public.culture_media FOR SELECT TO anon, authenticated
  USING (status = 'published' AND access_level = 'public'
    AND EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published'));
CREATE POLICY public_source ON public.culture_sources FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' AND access_level = 'public'
    AND EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published'));
CREATE POLICY public_assessment ON public.regeneration_needs FOR SELECT TO anon, authenticated
  USING (status = 'published' AND EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published')
    AND (location_id IS NULL OR EXISTS (SELECT 1 FROM public.culture_locations l WHERE l.id = location_id)));
CREATE POLICY public_courses ON public.courses FOR SELECT TO anon, authenticated
  USING (status = 'published' AND EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published'));
CREATE POLICY public_lessons ON public.lessons FOR SELECT TO anon, authenticated
  USING (status = 'published' AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.status = 'published'));

-- Quiz answers and immutable snapshots have no client read grant.
GRANT SELECT (id,lesson_id,passing_score,version,status) ON public.quizzes TO authenticated;
CREATE POLICY published_quiz_metadata ON public.quizzes FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND status = 'published'
    AND EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_id AND l.status = 'published'));
GRANT SELECT (id,quiz_id,user_id,quiz_version,score,completed_at,created_at) ON public.quiz_attempts TO authenticated;
CREATE POLICY own_quiz_results ON public.quiz_attempts FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()));
GRANT SELECT, INSERT (user_id,lesson_id,status,completed_at),
  UPDATE (status,completed_at) ON public.learning_progress TO authenticated;
CREATE POLICY own_progress ON public.learning_progress FOR ALL TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()))
  WITH CHECK ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_id AND l.status = 'published'));

GRANT SELECT ON public.programs TO anon, authenticated;
GRANT INSERT (culture_id,partner_id,type,title,description,capacity), UPDATE (title,description,capacity,status)
  ON public.programs TO authenticated;
CREATE POLICY public_programs ON public.programs FOR SELECT TO anon, authenticated
  USING (status = 'published' AND EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published')
    AND EXISTS (SELECT 1 FROM public.partners p WHERE p.id = partner_id AND p.status = 'verified'));
CREATE POLICY program_owner_read ON public.programs FOR SELECT TO authenticated
  USING (warisan_private.my_verified_partner(partner_id) OR warisan_private.my_mentoring(id) OR (SELECT warisan_private.is_admin()));
CREATE POLICY program_owner_create ON public.programs FOR INSERT TO authenticated
  WITH CHECK (warisan_private.my_verified_partner(partner_id) AND status = 'draft');
CREATE POLICY program_owner_edit ON public.programs FOR UPDATE TO authenticated
  USING (warisan_private.my_verified_partner(partner_id) OR (SELECT warisan_private.is_admin()));
GRANT SELECT (id,program_id,starts_at,ends_at,capacity,price), INSERT (program_id,starts_at,ends_at,capacity,price,
  location_name,address,province,city,latitude,longitude,location_visibility),
  UPDATE (starts_at,ends_at,capacity,price,location_name,address,province,city,latitude,longitude,location_visibility)
  ON public.program_sessions TO authenticated;
GRANT SELECT (id,program_id,starts_at,ends_at,capacity,price) ON public.program_sessions TO anon;
CREATE POLICY public_session ON public.program_sessions FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.programs p WHERE p.id = program_id AND p.status = 'published'));
CREATE POLICY owner_session ON public.program_sessions FOR ALL TO authenticated
  USING (warisan_private.my_program(program_id))
  WITH CHECK (warisan_private.my_program(program_id));

GRANT SELECT, INSERT (program_id,mentor_id), DELETE ON public.program_mentors TO authenticated;
CREATE POLICY mentor_list ON public.program_mentors FOR SELECT TO authenticated
  USING (warisan_private.my_program(program_id) OR warisan_private.my_mentoring(program_id));
CREATE POLICY owner_add_mentor ON public.program_mentors FOR INSERT TO authenticated
  WITH CHECK (warisan_private.my_program(program_id));
CREATE POLICY owner_remove_mentor ON public.program_mentors FOR DELETE TO authenticated
  USING (warisan_private.my_program(program_id));

GRANT SELECT, INSERT (program_id,user_id,motivation), UPDATE (status) ON public.program_applications TO authenticated;
CREATE POLICY application_read ON public.program_applications FOR SELECT TO authenticated
  USING (warisan_private.can_read_application(id));
CREATE POLICY own_application_submit ON public.program_applications FOR INSERT TO authenticated
  WITH CHECK ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()) AND status = 'submitted');
CREATE POLICY application_review ON public.program_applications FOR UPDATE TO authenticated
  USING (warisan_private.my_program(program_id));
CREATE POLICY application_withdraw ON public.program_applications FOR UPDATE TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()))
  WITH CHECK ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()) AND status = 'withdrawn');

GRANT SELECT ON public.bookings TO authenticated;
CREATE POLICY booking_participants ON public.bookings FOR SELECT TO authenticated
  USING (warisan_private.can_read_booking(id));
GRANT SELECT, INSERT (program_id,title,description,sort_order), UPDATE (title,description,sort_order)
  ON public.program_milestones TO authenticated;
CREATE POLICY milestone_read ON public.program_milestones FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND (warisan_private.my_program(program_id)
    OR warisan_private.my_mentoring(program_id) OR EXISTS (
      SELECT 1 FROM public.program_applications a WHERE a.program_id = program_milestones.program_id
        AND a.user_id = (SELECT auth.uid()) AND a.status IN ('accepted','in_progress','completed')
    )));
CREATE POLICY milestone_owner ON public.program_milestones FOR ALL TO authenticated
  USING (warisan_private.my_program(program_id)) WITH CHECK (warisan_private.my_program(program_id));
GRANT SELECT (id,milestone_id,application_id,status,reviewed_at,created_at,updated_at),
  INSERT (milestone_id,application_id,evidence_path,status), UPDATE (status,reviewed_at)
  ON public.milestone_progress TO authenticated;
CREATE POLICY milestone_progress_read ON public.milestone_progress FOR SELECT TO authenticated
  USING (warisan_private.can_read_application(application_id));
CREATE POLICY milestone_mentor_submit ON public.milestone_progress FOR INSERT TO authenticated
  WITH CHECK (warisan_private.my_mentored_application(application_id));
CREATE POLICY milestone_mentor_review ON public.milestone_progress FOR UPDATE TO authenticated
  USING (warisan_private.my_mentored_application(application_id));

GRANT SELECT, INSERT (application_id,mentor_id,score,feedback,result) ON public.skill_evaluations TO authenticated;
CREATE POLICY evaluation_read ON public.skill_evaluations FOR SELECT TO authenticated
  USING (warisan_private.can_read_application(application_id));
CREATE POLICY assigned_evaluation ON public.skill_evaluations FOR INSERT TO authenticated
  WITH CHECK (mentor_id = (SELECT auth.uid()) AND warisan_private.my_mentored_application(application_id));

GRANT SELECT (id,culture_id,title,description,visibility,created_at,updated_at) ON public.portfolio_items TO anon;
GRANT INSERT (user_id,culture_id,title,description,media_path,visibility),
  UPDATE (culture_id,title,description,media_path,visibility), DELETE ON public.portfolio_items TO authenticated;
-- Authenticated public readers also inherit column restrictions: media_path is guarded by Storage policies.
GRANT SELECT (id,culture_id,title,description,visibility,created_at,updated_at,user_id) ON public.portfolio_items TO authenticated;
CREATE POLICY public_portfolio ON public.portfolio_items FOR SELECT TO anon, authenticated USING (visibility = 'public');
CREATE POLICY owner_portfolio ON public.portfolio_items FOR ALL TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()))
  WITH CHECK ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()));
GRANT SELECT ON public.skills TO anon, authenticated;
CREATE POLICY public_skill ON public.skills FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published'));
GRANT SELECT, INSERT (evaluation_id,skill_id,level) ON public.skill_validations TO authenticated;
CREATE POLICY skill_validation_read ON public.skill_validations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.skill_evaluations e WHERE e.id = evaluation_id));
CREATE POLICY mentor_validates ON public.skill_validations FOR INSERT TO authenticated
  WITH CHECK (warisan_private.my_evaluation(evaluation_id));

GRANT SELECT (id,booking_id,amount,payment_method,status,paid_at,created_at,updated_at)
  ON public.transactions TO authenticated;
CREATE POLICY transaction_participants ON public.transactions FOR SELECT TO authenticated
  USING (warisan_private.can_read_booking(booking_id));
GRANT SELECT (id,rating,comment,status,created_at) ON public.reviews TO anon;
GRANT SELECT (id,booking_id,rating,comment,status,created_at,updated_at),
  INSERT (booking_id,rating,comment) ON public.reviews TO authenticated;
CREATE POLICY published_reviews ON public.reviews FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY booking_review_owner ON public.reviews FOR SELECT TO authenticated USING (warisan_private.my_completed_booking(booking_id));
CREATE POLICY completed_booking_review ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (warisan_private.my_completed_booking(booking_id) AND status = 'pending');
GRANT SELECT, UPDATE (read_at) ON public.notifications TO authenticated;
CREATE POLICY own_notifications ON public.notifications FOR ALL TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()));
GRANT SELECT, INSERT (user_id,culture_id,course_id,program_id), DELETE ON public.bookmarks TO authenticated;
CREATE POLICY own_bookmarks ON public.bookmarks FOR ALL TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()))
  WITH CHECK ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()) AND (
    EXISTS (SELECT 1 FROM public.cultures c WHERE c.id = culture_id AND c.status = 'published')
    OR EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.status = 'published')
    OR EXISTS (SELECT 1 FROM public.programs p WHERE p.id = program_id AND p.status = 'published')
  ));

GRANT SELECT (id,title,publisher,source_type,access_level,verification_status,status,version,created_at,updated_at)
  ON public.knowledge_sources TO authenticated;
CREATE POLICY admin_knowledge_metadata ON public.knowledge_sources FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_admin()));
GRANT UPDATE (feedback_rating,feedback_reason),
  SELECT (request_id,user_id,status,feedback_rating,created_at) ON public.ai_request_logs TO authenticated;
CREATE POLICY own_ai_feedback ON public.ai_request_logs FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()));
CREATE POLICY own_ai_feedback_edit ON public.ai_request_logs FOR UPDATE TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()) AND status <> 'processing');
GRANT SELECT (id,action,entity_type,entity_id,created_at) ON public.audit_logs TO authenticated;
CREATE POLICY admin_audit_metadata ON public.audit_logs FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_admin()));
GRANT SELECT, INSERT (user_id,consent_type,policy_version) ON public.consent_records TO authenticated;
CREATE POLICY own_consent ON public.consent_records FOR SELECT TO authenticated
  USING ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()));
CREATE POLICY own_consent_grant ON public.consent_records FOR INSERT TO authenticated
  WITH CHECK ((SELECT warisan_private.is_active()) AND user_id = (SELECT auth.uid()));

-- Authorized administrators may moderate published entities. Sensitive reads
-- and operations requiring reauthentication still use the privileged server path.
DO $$
DECLARE rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['culture_categories','cultures','culture_locations','culture_media','culture_sources',
      'regeneration_needs','courses','lessons','skills']
  LOOP
    EXECUTE format('GRANT INSERT, UPDATE ON public.%I TO authenticated', rel);
    EXECUTE format('CREATE POLICY admin_moderation ON public.%I FOR ALL TO authenticated
      USING ((SELECT warisan_private.is_admin())) WITH CHECK ((SELECT warisan_private.is_admin()))', rel);
  END LOOP;
END $$;

-- An explicit, authorized server client may bypass RLS. Booking/payment
-- writes must use the constrained database routines, not whole-table grants.
DO $$
DECLARE rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['profiles','partners','partner_verifications','culture_categories','cultures',
    'culture_locations','culture_media','culture_sources','regeneration_needs','courses','lessons','quizzes',
    'quiz_attempts','learning_progress','programs','program_sessions','program_mentors','program_applications',
    'bookings','program_milestones','milestone_progress','skill_evaluations','portfolio_items','skills',
    'skill_validations','transactions','reviews','notifications','bookmarks','knowledge_sources',
    'knowledge_chunks','ai_request_logs','audit_logs','consent_records']
  LOOP
    EXECUTE format('GRANT SELECT ON public.%I TO service_role', rel);
    IF rel NOT IN ('bookings','transactions','ai_request_logs') THEN
      EXECUTE format('GRANT INSERT ON public.%I TO service_role', rel);
    END IF;
    IF rel NOT IN ('bookings','transactions','quiz_attempts','audit_logs','ai_request_logs') THEN
      EXECUTE format('GRANT UPDATE ON public.%I TO service_role', rel);
    END IF;
  END LOOP;
END $$;
GRANT UPDATE (status) ON public.bookings TO service_role;
GRANT UPDATE (status,error_code,input_tokens,output_tokens,embedding_tokens,latency_ms,source_references)
  ON public.ai_request_logs TO service_role;
GRANT DELETE ON public.bookmarks, public.notifications, public.knowledge_chunks, public.portfolio_items TO service_role;

