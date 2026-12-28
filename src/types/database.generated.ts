export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      ai_request_logs: {
        Row: {
          created_at: string;
          embedding_tokens: number | null;
          error_code: string | null;
          feedback_rating: number | null;
          feedback_reason: string | null;
          id: string;
          input_tokens: number | null;
          latency_ms: number | null;
          model_name: string;
          output_tokens: number | null;
          provider: string;
          request_id: string;
          source_references: Json | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          embedding_tokens?: number | null;
          error_code?: string | null;
          feedback_rating?: number | null;
          feedback_reason?: string | null;
          id?: string;
          input_tokens?: number | null;
          latency_ms?: number | null;
          model_name: string;
          output_tokens?: number | null;
          provider: string;
          request_id: string;
          source_references?: Json | null;
          status: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          embedding_tokens?: number | null;
          error_code?: string | null;
          feedback_rating?: number | null;
          feedback_reason?: string | null;
          id?: string;
          input_tokens?: number | null;
          latency_ms?: number | null;
          model_name?: string;
          output_tokens?: number | null;
          provider?: string;
          request_id?: string;
          source_references?: Json | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_request_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          metadata: NonNullable<Json>;
          request_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          metadata?: NonNullable<Json>;
          request_id?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          metadata?: NonNullable<Json>;
          request_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: {
          created_at: string;
          expires_at: string | null;
          id: string;
          idempotency_key: string;
          quantity: number;
          session_id: string;
          status: string;
          total_price: number;
          unit_price: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          idempotency_key: string;
          quantity: number;
          session_id: string;
          status?: string;
          total_price: number;
          unit_price: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          idempotency_key?: string;
          quantity?: number;
          session_id?: string;
          status?: string;
          total_price?: number;
          unit_price?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "program_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bookmarks: {
        Row: {
          course_id: string | null;
          created_at: string;
          culture_id: string | null;
          id: string;
          program_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          course_id?: string | null;
          created_at?: string;
          culture_id?: string | null;
          id?: string;
          program_id?: string | null;
          user_id: string;
        };
        Update: {
          course_id?: string | null;
          created_at?: string;
          culture_id?: string | null;
          id?: string;
          program_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookmarks_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmarks_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmarks_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmarks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      consent_records: {
        Row: {
          consent_type: string;
          created_at: string;
          granted_at: string;
          id: string;
          policy_version: string;
          revoked_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          consent_type: string;
          created_at?: string;
          granted_at?: string;
          id?: string;
          policy_version: string;
          revoked_at?: string | null;
          user_id: string;
        };
        Update: {
          consent_type?: string;
          created_at?: string;
          granted_at?: string;
          id?: string;
          policy_version?: string;
          revoked_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "consent_records_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          created_at: string;
          culture_id: string;
          description: string | null;
          difficulty: string;
          id: string;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          culture_id: string;
          description?: string | null;
          difficulty: string;
          id?: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          culture_id?: string;
          description?: string | null;
          difficulty?: string;
          id?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
        ];
      };
      culture_categories: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      culture_locations: {
        Row: {
          access_level: string;
          city: string | null;
          coordinate_precision: string;
          created_at: string;
          culture_id: string;
          id: string;
          latitude: number;
          location_name: string;
          location_type: string;
          longitude: number;
          province: string;
          source_id: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          access_level?: string;
          city?: string | null;
          coordinate_precision: string;
          created_at?: string;
          culture_id: string;
          id?: string;
          latitude: number;
          location_name: string;
          location_type: string;
          longitude: number;
          province: string;
          source_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          access_level?: string;
          city?: string | null;
          coordinate_precision?: string;
          created_at?: string;
          culture_id?: string;
          id?: string;
          latitude?: number;
          location_name?: string;
          location_type?: string;
          longitude?: number;
          province?: string;
          source_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "culture_locations_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "culture_locations_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "culture_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      culture_media: {
        Row: {
          access_level: string;
          attribution: string | null;
          caption: string | null;
          created_at: string;
          culture_id: string;
          id: string;
          media_type: string;
          rights_metadata: Json | null;
          status: string;
          storage_path: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          access_level?: string;
          attribution?: string | null;
          caption?: string | null;
          created_at?: string;
          culture_id: string;
          id?: string;
          media_type: string;
          rights_metadata?: Json | null;
          status?: string;
          storage_path: string;
          updated_at?: string;
        };
        Update: {
          access_level?: string;
          attribution?: string | null;
          caption?: string | null;
          created_at?: string;
          culture_id?: string;
          id?: string;
          media_type?: string;
          rights_metadata?: Json | null;
          status?: string;
          storage_path?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "culture_media_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
        ];
      };
      culture_sources: {
        Row: {
          access_level: string;
          created_at: string;
          culture_id: string;
          id: string;
          publisher: string | null;
          source_url: string | null;
          title: string;
          updated_at: string;
          verification_status: string;
        };
        ComputedFields: never;
        Insert: {
          access_level?: string;
          created_at?: string;
          culture_id: string;
          id?: string;
          publisher?: string | null;
          source_url?: string | null;
          title: string;
          updated_at?: string;
          verification_status?: string;
        };
        Update: {
          access_level?: string;
          created_at?: string;
          culture_id?: string;
          id?: string;
          publisher?: string | null;
          source_url?: string | null;
          title?: string;
          updated_at?: string;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "culture_sources_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
        ];
      };
      cultures: {
        Row: {
          category_id: string;
          created_at: string;
          description: string;
          history: string | null;
          id: string;
          name: string;
          philosophy: string | null;
          slug: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          description: string;
          history?: string | null;
          id?: string;
          name: string;
          philosophy?: string | null;
          slug: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          description?: string;
          history?: string | null;
          id?: string;
          name?: string;
          philosophy?: string | null;
          slug?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cultures_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "culture_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      knowledge_chunks: {
        Row: {
          chunk_index: number;
          content: string;
          created_at: string;
          embedding: string;
          embedding_model: string;
          id: string;
          metadata: Json | null;
          search_vector: unknown;
          source_id: string;
          token_count: number;
        };
        ComputedFields: never;
        Insert: {
          chunk_index: number;
          content: string;
          created_at?: string;
          embedding: string;
          embedding_model: string;
          id?: string;
          metadata?: Json | null;
          search_vector: unknown;
          source_id: string;
          token_count: number;
        };
        Update: {
          chunk_index?: number;
          content?: string;
          created_at?: string;
          embedding?: string;
          embedding_model?: string;
          id?: string;
          metadata?: Json | null;
          search_vector?: unknown;
          source_id?: string;
          token_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "knowledge_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      knowledge_sources: {
        Row: {
          access_level: string;
          content_hash: string;
          created_at: string;
          culture_id: string | null;
          id: string;
          publisher: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          rights_metadata: Json | null;
          source_type: string;
          source_url: string | null;
          status: string;
          storage_path: string | null;
          title: string;
          updated_at: string;
          verification_status: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          access_level?: string;
          content_hash: string;
          created_at?: string;
          culture_id?: string | null;
          id?: string;
          publisher?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights_metadata?: Json | null;
          source_type: string;
          source_url?: string | null;
          status?: string;
          storage_path?: string | null;
          title: string;
          updated_at?: string;
          verification_status?: string;
          version?: number;
        };
        Update: {
          access_level?: string;
          content_hash?: string;
          created_at?: string;
          culture_id?: string | null;
          id?: string;
          publisher?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights_metadata?: Json | null;
          source_type?: string;
          source_url?: string | null;
          status?: string;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
          verification_status?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "knowledge_sources_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "knowledge_sources_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      learning_progress: {
        Row: {
          completed_at: string | null;
          created_at: string;
          id: string;
          lesson_id: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          lesson_id: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          lesson_id?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "learning_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          content: NonNullable<Json>;
          course_id: string;
          created_at: string;
          id: string;
          sort_order: number;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          course_id: string;
          created_at?: string;
          id?: string;
          sort_order: number;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          content?: NonNullable<Json>;
          course_id?: string;
          created_at?: string;
          id?: string;
          sort_order?: number;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      midtrans_payments: {
        Row: {
          booking_id: string;
          created_at: string;
          currency: string;
          exception_code: string | null;
          fraud_status: string | null;
          gross_amount_raw: string;
          id: string;
          last_synced_at: string | null;
          notification_count: number;
          payment_type: string | null;
          provider: string;
          provider_order_id: string;
          provider_status: string;
          provider_transaction_id: string | null;
          redacted_payload: NonNullable<Json>;
          snap_redirect_url: string | null;
          snap_token: string | null;
          transaction_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          created_at?: string;
          currency?: string;
          exception_code?: string | null;
          fraud_status?: string | null;
          gross_amount_raw: string;
          id?: string;
          last_synced_at?: string | null;
          notification_count?: number;
          payment_type?: string | null;
          provider?: string;
          provider_order_id: string;
          provider_status?: string;
          provider_transaction_id?: string | null;
          redacted_payload?: NonNullable<Json>;
          snap_redirect_url?: string | null;
          snap_token?: string | null;
          transaction_id: string;
          updated_at?: string;
        };
        Update: {
          booking_id?: string;
          created_at?: string;
          currency?: string;
          exception_code?: string | null;
          fraud_status?: string | null;
          gross_amount_raw?: string;
          id?: string;
          last_synced_at?: string | null;
          notification_count?: number;
          payment_type?: string | null;
          provider?: string;
          provider_order_id?: string;
          provider_status?: string;
          provider_transaction_id?: string | null;
          redacted_payload?: NonNullable<Json>;
          snap_redirect_url?: string | null;
          snap_token?: string | null;
          transaction_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "midtrans_payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "midtrans_payments_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: true;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
        ];
      };
      milestone_progress: {
        Row: {
          application_id: string;
          created_at: string;
          evidence_path: string | null;
          id: string;
          milestone_id: string;
          reviewed_at: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          created_at?: string;
          evidence_path?: string | null;
          id?: string;
          milestone_id: string;
          reviewed_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          created_at?: string;
          evidence_path?: string | null;
          id?: string;
          milestone_id?: string;
          reviewed_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "milestone_progress_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "program_applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "milestone_progress_milestone_id_fkey";
            columns: ["milestone_id"];
            isOneToOne: false;
            referencedRelation: "program_milestones";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          read_at?: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      partner_verifications: {
        Row: {
          created_at: string;
          document_path: string | null;
          id: string;
          notes: string | null;
          partner_id: string;
          reviewed_at: string | null;
          reviewer_id: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          document_path?: string | null;
          id?: string;
          notes?: string | null;
          partner_id: string;
          reviewed_at?: string | null;
          reviewer_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          document_path?: string | null;
          id?: string;
          notes?: string | null;
          partner_id?: string;
          reviewed_at?: string | null;
          reviewer_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "partner_verifications_partner_id_fkey";
            columns: ["partner_id"];
            isOneToOne: false;
            referencedRelation: "partners";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_verifications_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      partners: {
        Row: {
          contact_info: Json | null;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          owner_id: string;
          status: string;
          type: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          contact_info?: Json | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          owner_id: string;
          status?: string;
          type: string;
          updated_at?: string;
        };
        Update: {
          contact_info?: Json | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          owner_id?: string;
          status?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "partners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      portfolio_items: {
        Row: {
          created_at: string;
          culture_id: string;
          description: string | null;
          id: string;
          media_path: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          culture_id: string;
          description?: string | null;
          id?: string;
          media_path?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
          visibility?: string;
        };
        Update: {
          created_at?: string;
          culture_id?: string;
          description?: string | null;
          id?: string;
          media_path?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portfolio_items_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portfolio_items_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          account_status: string;
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          full_name: string;
          id: string;
          portfolio_visibility: string;
          privacy_settings: NonNullable<Json>;
          role: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_status?: string;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          full_name: string;
          id: string;
          portfolio_visibility?: string;
          privacy_settings?: NonNullable<Json>;
          role?: string;
          updated_at?: string;
        };
        Update: {
          account_status?: string;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          full_name?: string;
          id?: string;
          portfolio_visibility?: string;
          privacy_settings?: NonNullable<Json>;
          role?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      program_applications: {
        Row: {
          created_at: string;
          id: string;
          motivation: string | null;
          program_id: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          motivation?: string | null;
          program_id: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          motivation?: string | null;
          program_id?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_applications_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      program_mentors: {
        Row: {
          created_at: string;
          mentor_id: string;
          program_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          mentor_id: string;
          program_id: string;
        };
        Update: {
          created_at?: string;
          mentor_id?: string;
          program_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_mentors_mentor_id_fkey";
            columns: ["mentor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_mentors_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      program_milestones: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          program_id: string;
          sort_order: number;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          program_id: string;
          sort_order: number;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          program_id?: string;
          sort_order?: number;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_milestones_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      program_sessions: {
        Row: {
          address: string | null;
          capacity: number;
          city: string | null;
          created_at: string;
          ends_at: string;
          id: string;
          latitude: number | null;
          location_name: string | null;
          location_visibility: string;
          longitude: number | null;
          price: number;
          program_id: string;
          province: string | null;
          starts_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          capacity: number;
          city?: string | null;
          created_at?: string;
          ends_at: string;
          id?: string;
          latitude?: number | null;
          location_name?: string | null;
          location_visibility?: string;
          longitude?: number | null;
          price?: number;
          program_id: string;
          province?: string | null;
          starts_at: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          capacity?: number;
          city?: string | null;
          created_at?: string;
          ends_at?: string;
          id?: string;
          latitude?: number | null;
          location_name?: string | null;
          location_visibility?: string;
          longitude?: number | null;
          price?: number;
          program_id?: string;
          province?: string | null;
          starts_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_sessions_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      programs: {
        Row: {
          capacity: number | null;
          created_at: string;
          culture_id: string;
          description: string;
          id: string;
          partner_id: string;
          status: string;
          title: string;
          type: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          capacity?: number | null;
          created_at?: string;
          culture_id: string;
          description: string;
          id?: string;
          partner_id: string;
          status?: string;
          title: string;
          type: string;
          updated_at?: string;
        };
        Update: {
          capacity?: number | null;
          created_at?: string;
          culture_id?: string;
          description?: string;
          id?: string;
          partner_id?: string;
          status?: string;
          title?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "programs_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_partner_id_fkey";
            columns: ["partner_id"];
            isOneToOne: false;
            referencedRelation: "partners";
            referencedColumns: ["id"];
          },
        ];
      };
      quiz_attempts: {
        Row: {
          answers: NonNullable<Json>;
          completed_at: string;
          created_at: string;
          id: string;
          quiz_id: string;
          quiz_snapshot: NonNullable<Json>;
          quiz_version: number;
          score: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers: NonNullable<Json>;
          completed_at?: string;
          created_at?: string;
          id?: string;
          quiz_id: string;
          quiz_snapshot: NonNullable<Json>;
          quiz_version: number;
          score: number;
          user_id: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          completed_at?: string;
          created_at?: string;
          id?: string;
          quiz_id?: string;
          quiz_snapshot?: NonNullable<Json>;
          quiz_version?: number;
          score?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizzes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiz_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      quizzes: {
        Row: {
          created_at: string;
          id: string;
          lesson_id: string;
          passing_score: number;
          questions: NonNullable<Json>;
          status: string;
          updated_at: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          lesson_id: string;
          passing_score: number;
          questions: NonNullable<Json>;
          status?: string;
          updated_at?: string;
          version?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          lesson_id?: string;
          passing_score?: number;
          questions?: NonNullable<Json>;
          status?: string;
          updated_at?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "quizzes_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      regeneration_needs: {
        Row: {
          assessment_notes: string | null;
          created_at: string;
          culture_id: string;
          evidence: string;
          id: string;
          location_id: string | null;
          priority_level: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          source_id: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assessment_notes?: string | null;
          created_at?: string;
          culture_id: string;
          evidence: string;
          id?: string;
          location_id?: string | null;
          priority_level: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          source_id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          assessment_notes?: string | null;
          created_at?: string;
          culture_id?: string;
          evidence?: string;
          id?: string;
          location_id?: string | null;
          priority_level?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          source_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regeneration_needs_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regeneration_needs_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "culture_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regeneration_needs_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regeneration_needs_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "culture_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      regeneration_public_summaries: {
        Row: {
          assessment_id: string;
          barriers: number;
          barriers_evidence: string;
          community_input: string;
          method_version: string;
          period_end: string;
          period_start: string;
          priority_level: string | null;
          reason: string;
          scope: string;
          source_date: string | null;
          source_id: string;
          source_reference: string;
          successors: number;
          successors_evidence: string;
          transmission: number;
          transmission_evidence: string;
        };
        ComputedFields: never;
        Insert: {
          assessment_id: string;
          barriers: number;
          barriers_evidence: string;
          community_input: string;
          method_version?: string;
          period_end: string;
          period_start: string;
          priority_level?: never;
          reason: string;
          scope: string;
          source_date?: string | null;
          source_id: string;
          source_reference: string;
          successors: number;
          successors_evidence: string;
          transmission: number;
          transmission_evidence: string;
        };
        Update: {
          assessment_id?: string;
          barriers?: number;
          barriers_evidence?: string;
          community_input?: string;
          method_version?: string;
          period_end?: string;
          period_start?: string;
          priority_level?: never;
          reason?: string;
          scope?: string;
          source_date?: string | null;
          source_id?: string;
          source_reference?: string;
          successors?: number;
          successors_evidence?: string;
          transmission?: number;
          transmission_evidence?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regeneration_public_summaries_assessment_id_fkey";
            columns: ["assessment_id"];
            isOneToOne: true;
            referencedRelation: "regeneration_needs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regeneration_public_summaries_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "culture_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          booking_id: string;
          comment: string | null;
          created_at: string;
          id: string;
          rating: number;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          rating: number;
          status?: string;
          updated_at?: string;
        };
        Update: {
          booking_id?: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          rating?: number;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      skill_evaluations: {
        Row: {
          application_id: string;
          created_at: string;
          feedback: string | null;
          id: string;
          mentor_id: string;
          result: string;
          score: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          created_at?: string;
          feedback?: string | null;
          id?: string;
          mentor_id: string;
          result: string;
          score: number;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          created_at?: string;
          feedback?: string | null;
          id?: string;
          mentor_id?: string;
          result?: string;
          score?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "skill_evaluations_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "program_applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "skill_evaluations_mentor_id_fkey";
            columns: ["mentor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      skill_validations: {
        Row: {
          created_at: string;
          evaluation_id: string;
          id: string;
          level: string;
          skill_id: string;
          status: string;
          updated_at: string;
          validated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          evaluation_id: string;
          id?: string;
          level: string;
          skill_id: string;
          status?: string;
          updated_at?: string;
          validated_at?: string;
        };
        Update: {
          created_at?: string;
          evaluation_id?: string;
          id?: string;
          level?: string;
          skill_id?: string;
          status?: string;
          updated_at?: string;
          validated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "skill_validations_evaluation_id_fkey";
            columns: ["evaluation_id"];
            isOneToOne: false;
            referencedRelation: "skill_evaluations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "skill_validations_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      skills: {
        Row: {
          created_at: string;
          culture_id: string;
          description: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          culture_id: string;
          description?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          culture_id?: string;
          description?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "skills_culture_id_fkey";
            columns: ["culture_id"];
            isOneToOne: false;
            referencedRelation: "cultures";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          amount: number;
          booking_id: string;
          created_at: string;
          id: string;
          idempotency_key: string;
          paid_at: string | null;
          payment_method: string;
          proof_path: string | null;
          reference: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          booking_id: string;
          created_at?: string;
          id?: string;
          idempotency_key: string;
          paid_at?: string | null;
          payment_method: string;
          proof_path?: string | null;
          reference?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          booking_id?: string;
          created_at?: string;
          id?: string;
          idempotency_key?: string;
          paid_at?: string | null;
          payment_method?: string;
          proof_path?: string | null;
          reference?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      workshop_tickets: {
        Row: {
          booking_id: string;
          checked_in_at: string | null;
          checked_in_by: string | null;
          created_at: string;
          id: string;
          issued_at: string;
          qr_token_hash: string;
          session_id: string;
          status: string;
          ticket_code: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          created_at?: string;
          id?: string;
          issued_at?: string;
          qr_token_hash: string;
          session_id: string;
          status?: string;
          ticket_code: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          booking_id?: string;
          checked_in_at?: string | null;
          checked_in_by?: string | null;
          created_at?: string;
          id?: string;
          issued_at?: string;
          qr_token_hash?: string;
          session_id?: string;
          status?: string;
          ticket_code?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workshop_tickets_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workshop_tickets_checked_in_by_fkey";
            columns: ["checked_in_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workshop_tickets_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "program_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workshop_tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      complete_google_registration: {
        Args: {
          accept_privacy: boolean;
          accept_terms: boolean;
          age_18_confirmed: boolean;
        };
        Returns: undefined;
      };
      session_status: { Args: { action?: string }; Returns: Json };
      current_auth_context: { Args: Record<PropertyKey, never>; Returns: Json };
      reserve_auth_attempt: {
        Args: { identity_key: string; ip_key: string; operation: string };
        Returns: boolean;
      };
      warisan_cancel_unpaid_booking: {
        Args: { p_actor: string; p_booking_id: string };
        Returns: {
          booking_id: string;
          status: string;
        }[];
      };
      warisan_checkin_workshop_ticket: {
        Args: {
          p_now?: string;
          p_partner_actor: string;
          p_qr_token_hash?: string;
          p_session_id: string;
          p_ticket_code?: string;
        };
        Returns: {
          booking_id: string;
          checked_in_at: string;
          outcome: string;
          participant_name: string;
          ticket_code: string;
          ticket_id: string;
        }[];
      };
      warisan_expire_due_bookings: {
        Args: { p_batch_size?: number };
        Returns: number;
      };
      warisan_init_midtrans_payment: {
        Args: {
          p_actor: string;
          p_booking_id: string;
          p_order_id: string;
          p_retry_key: string;
          p_snap_redirect_url?: string;
          p_snap_token?: string;
        };
        Returns: {
          amount: number;
          provider_order_id: string;
          reused: boolean;
          snap_redirect_url: string;
          snap_token: string;
          status: string;
          transaction_id: string;
        }[];
      };
      warisan_issue_workshop_ticket: {
        Args: {
          p_booking_id: string;
          p_qr_token_hash: string;
          p_ticket_code: string;
        };
        Returns: {
          already_existed: boolean;
          issued_at: string;
          status: string;
          ticket_code: string;
          ticket_id: string;
        }[];
      };
      warisan_request_simulated_withdrawal: {
        Args: { p_actor: string; p_amount: number; p_id: string };
        Returns: string;
      };
      warisan_review_simulated_withdrawal: {
        Args: {
          p_actor: string;
          p_decision: string;
          p_id: string;
          p_note: string;
        };
        Returns: string;
      };
      warisan_simulated_withdrawal_report: {
        Args: { p_actor: string };
        Returns: Json;
      };
      warisan_workshop_revenue_report: {
        Args: { p_owner_id?: string; p_since?: string; p_status?: string };
        Returns: Json;
      };
      warisan_reconcile_midtrans_payment: {
        Args: {
          p_exception_code: string;
          p_fraud_status: string;
          p_gross_amount_raw: string;
          p_internal_tx_status: string;
          p_order_id: string;
          p_payment_type: string;
          p_provider_status: string;
          p_provider_transaction_id: string;
          p_qr_token_hash?: string;
          p_redacted_payload: Json;
          p_ticket_code?: string;
        };
        Returns: {
          booking_id: string;
          booking_status: string;
          exception_code: string;
          ticket_code: string;
          ticket_id: string;
          transaction_id: string;
          transaction_status: string;
        }[];
      };
      warisan_reserve_workshop_booking: {
        Args: {
          p_actor: string;
          p_hold_until: string;
          p_quantity: number;
          p_retry_key: string;
          p_session_id: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
