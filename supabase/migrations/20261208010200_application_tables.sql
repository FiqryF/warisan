-- Physical baseline: docs/architecture/database.dbml.

CREATE TABLE public.profiles (
  id uuid NOT NULL PRIMARY KEY,
  full_name varchar(150) NOT NULL,
  role varchar(20) NOT NULL DEFAULT 'user',
  account_status varchar(20) NOT NULL DEFAULT 'active',
  avatar_path text,
  bio text,
  portfolio_visibility varchar(20) NOT NULL DEFAULT 'private',
  privacy_settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.partners (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id uuid NOT NULL,
  name varchar(150) NOT NULL,
  type varchar(30) NOT NULL,
  description text,
  contact_info jsonb,
  status varchar(30) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.partners FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.partner_verifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id uuid NOT NULL,
  reviewer_id uuid,
  document_path text,
  status varchar(30) NOT NULL DEFAULT 'pending',
  notes text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.partner_verifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.partner_verifications FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.culture_categories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name varchar(150) NOT NULL,
  slug varchar(200) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.culture_categories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.culture_categories FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.cultures (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id uuid NOT NULL,
  name varchar(150) NOT NULL,
  slug varchar(200) NOT NULL UNIQUE,
  description text NOT NULL,
  history text,
  philosophy text,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cultures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cultures FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.culture_locations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  source_id uuid,
  location_name varchar(150) NOT NULL,
  location_type varchar(30) NOT NULL,
  province varchar(100) NOT NULL,
  city varchar(100),
  latitude numeric(9,6) NOT NULL,
  longitude numeric(9,6) NOT NULL,
  coordinate_precision varchar(20) NOT NULL,
  access_level varchar(20) NOT NULL DEFAULT 'private',
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.culture_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.culture_locations FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.culture_media (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  media_type varchar(30) NOT NULL,
  storage_path text NOT NULL,
  caption text,
  attribution text,
  rights_metadata jsonb,
  access_level varchar(20) NOT NULL DEFAULT 'private',
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.culture_media ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.culture_media FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.culture_sources (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  title varchar(255) NOT NULL,
  publisher varchar(255),
  source_url text,
  verification_status varchar(30) NOT NULL DEFAULT 'pending',
  access_level varchar(20) NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.culture_sources ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.culture_sources FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.regeneration_needs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  source_id uuid NOT NULL,
  location_id uuid,
  priority_level varchar(20) NOT NULL,
  evidence text NOT NULL,
  assessment_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.regeneration_needs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.regeneration_needs FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.courses (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  title varchar(255) NOT NULL,
  description text,
  difficulty varchar(20) NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.courses FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.lessons (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id uuid NOT NULL,
  title varchar(255) NOT NULL,
  content jsonb NOT NULL,
  sort_order integer NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lessons FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.quizzes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lesson_id uuid NOT NULL,
  questions jsonb NOT NULL,
  passing_score numeric(5,2) NOT NULL,
  version integer NOT NULL DEFAULT 1,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quizzes FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.quiz_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id uuid NOT NULL,
  user_id uuid NOT NULL,
  quiz_version integer NOT NULL,
  quiz_snapshot jsonb NOT NULL,
  answers jsonb NOT NULL,
  score numeric(5,2) NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quiz_attempts FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.learning_progress (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  lesson_id uuid NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'not_started',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_progress FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.programs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  partner_id uuid NOT NULL,
  type varchar(20) NOT NULL,
  title varchar(255) NOT NULL,
  description text NOT NULL,
  capacity integer,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.programs FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.program_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  capacity integer NOT NULL,
  price bigint NOT NULL DEFAULT 0,
  location_name varchar(150),
  address text,
  province varchar(100),
  city varchar(100),
  latitude numeric(9,6),
  longitude numeric(9,6),
  location_visibility varchar(20) NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.program_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.program_sessions FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.program_mentors (
  program_id uuid NOT NULL,
  mentor_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (program_id, mentor_id)
);
ALTER TABLE public.program_mentors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.program_mentors FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.program_applications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id uuid NOT NULL,
  user_id uuid NOT NULL,
  motivation text,
  status varchar(30) NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.program_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.program_applications FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.bookings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  quantity integer NOT NULL,
  unit_price bigint NOT NULL,
  total_price bigint NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'pending',
  expires_at timestamptz,
  idempotency_key varchar(128) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bookings FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.program_milestones (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id uuid NOT NULL,
  title varchar(255) NOT NULL,
  description text,
  sort_order integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.program_milestones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.program_milestones FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.milestone_progress (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  milestone_id uuid NOT NULL,
  application_id uuid NOT NULL,
  evidence_path text,
  status varchar(30) NOT NULL DEFAULT 'pending',
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.milestone_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.milestone_progress FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.skill_evaluations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id uuid NOT NULL,
  mentor_id uuid NOT NULL,
  score numeric(5,2) NOT NULL,
  feedback text,
  result varchar(30) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.skill_evaluations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.skill_evaluations FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.portfolio_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  culture_id uuid NOT NULL,
  title varchar(255) NOT NULL,
  description text,
  media_path text,
  visibility varchar(20) NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portfolio_items FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.skills (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  culture_id uuid NOT NULL,
  name varchar(150) NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.skills FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.skill_validations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evaluation_id uuid NOT NULL,
  skill_id uuid NOT NULL,
  level varchar(30) NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'valid',
  validated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.skill_validations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.skill_validations FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id uuid NOT NULL,
  amount bigint NOT NULL,
  payment_method varchar(30) NOT NULL,
  reference text,
  proof_path text,
  status varchar(30) NOT NULL DEFAULT 'pending',
  paid_at timestamptz,
  idempotency_key varchar(128) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.transactions FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.reviews (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id uuid NOT NULL UNIQUE,
  rating smallint NOT NULL,
  comment text,
  status varchar(30) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reviews FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  type varchar(30) NOT NULL,
  title varchar(255) NOT NULL,
  message text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notifications FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.bookmarks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  culture_id uuid,
  course_id uuid,
  program_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.bookmarks FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.knowledge_sources (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title varchar(255) NOT NULL,
  publisher varchar(255),
  source_url text,
  storage_path text,
  source_type varchar(30) NOT NULL,
  culture_id uuid,
  content_hash varchar(64) NOT NULL,
  access_level varchar(20) NOT NULL DEFAULT 'private',
  verification_status varchar(30) NOT NULL DEFAULT 'pending',
  reviewed_by uuid,
  reviewed_at timestamptz,
  rights_metadata jsonb,
  version integer NOT NULL DEFAULT 1,
  status varchar(30) NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.knowledge_sources ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knowledge_sources FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.knowledge_chunks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id uuid NOT NULL,
  content text NOT NULL,
  chunk_index integer NOT NULL,
  embedding extensions.vector(768) NOT NULL,
  embedding_model varchar(100) NOT NULL,
  search_vector tsvector NOT NULL,
  token_count integer NOT NULL,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knowledge_chunks FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.ai_request_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  request_id uuid NOT NULL UNIQUE,
  provider varchar(30) NOT NULL,
  model_name varchar(100) NOT NULL,
  source_references jsonb,
  input_tokens integer,
  output_tokens integer,
  embedding_tokens integer,
  latency_ms integer,
  status varchar(30) NOT NULL,
  error_code varchar(100),
  feedback_rating smallint,
  feedback_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_request_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_request_logs FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id uuid,
  action varchar(100) NOT NULL,
  entity_type varchar(100) NOT NULL,
  entity_id uuid,
  request_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.audit_logs FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.consent_records (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  consent_type varchar(50) NOT NULL,
  policy_version varchar(30) NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.consent_records FROM PUBLIC, anon, authenticated, service_role;
