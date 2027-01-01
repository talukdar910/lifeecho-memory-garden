export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_invites: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      archive_entries: {
        Row: {
          archived_at: string
          avatar_path: string | null
          biography: string | null
          country: string | null
          date_of_birth: string | null
          date_of_death: string | null
          death_report_id: string | null
          full_name: string
          id: string
          is_demo: boolean
          person_id: string
          profile_number: number
          published: boolean
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          avatar_path?: string | null
          biography?: string | null
          country?: string | null
          date_of_birth?: string | null
          date_of_death?: string | null
          death_report_id?: string | null
          full_name: string
          id?: string
          is_demo?: boolean
          person_id: string
          profile_number?: number
          published?: boolean
        }
        Update: {
          archived_at?: string
          avatar_path?: string | null
          biography?: string | null
          country?: string | null
          date_of_birth?: string | null
          date_of_death?: string | null
          death_report_id?: string | null
          full_name?: string
          id?: string
          is_demo?: boolean
          person_id?: string
          profile_number?: number
          published?: boolean
        }
        Relationships: []
      }
      archive_memories: {
        Row: {
          archive_entry_id: string
          body: string | null
          created_at: string
          emotion: string | null
          id: string
          kind: string
          media_path: string | null
          memory_date: string | null
          owner_id: string
          privacy: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archive_entry_id: string
          body?: string | null
          created_at?: string
          emotion?: string | null
          id?: string
          kind: string
          media_path?: string | null
          memory_date?: string | null
          owner_id?: string
          privacy?: string
          title: string
          updated_at?: string
        }
        Update: {
          archive_entry_id?: string
          body?: string | null
          created_at?: string
          emotion?: string | null
          id?: string
          kind?: string
          media_path?: string | null
          memory_date?: string | null
          owner_id?: string
          privacy?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_memories_archive_entry_id_fkey"
            columns: ["archive_entry_id"]
            isOneToOne: false
            referencedRelation: "archive_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          id: string
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target?: string | null
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          created_at: string
          id: string
          memory_id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          memory_id: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          memory_id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "life_memories"
            referencedColumns: ["id"]
          },
        ]
      }
      content_translations: {
        Row: {
          body: string | null
          created_at: string
          language: string
          memory_id: string
          memory_source: string
          source_revision: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          language: string
          memory_id: string
          memory_source: string
          source_revision: string
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          language?: string
          memory_id?: string
          memory_source?: string
          source_revision?: string
          title?: string
        }
        Relationships: []
      }
      conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_group: boolean
          last_message_at: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          is_group?: boolean
          last_message_at?: string
          title?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_group?: boolean
          last_message_at?: string
          title?: string | null
        }
        Relationships: []
      }
      death_reports: {
        Row: {
          created_at: string
          date_of_death: string
          id: string
          notes: string | null
          proof_path: string
          relationship: string | null
          reporter_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          subject_email: string
          subject_full_name: string
          subject_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_death: string
          id?: string
          notes?: string | null
          proof_path: string
          relationship?: string | null
          reporter_id: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          subject_email: string
          subject_full_name: string
          subject_id?: string | null
        }
        Update: {
          created_at?: string
          date_of_death?: string
          id?: string
          notes?: string | null
          proof_path?: string
          relationship?: string | null
          reporter_id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          subject_email?: string
          subject_full_name?: string
          subject_id?: string | null
        }
        Relationships: []
      }
      legacy_contacts: {
        Row: {
          contact_email: string
          contact_name: string | null
          created_at: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          contact_email: string
          contact_name?: string | null
          created_at?: string
          id?: string
          owner_id: string
        }
        Update: {
          contact_email?: string
          contact_name?: string | null
          created_at?: string
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      life_memories: {
        Row: {
          body: string | null
          created_at: string
          emotion: string | null
          hidden: boolean
          id: string
          kind: string
          media_path: string | null
          memory_date: string | null
          owner_id: string
          privacy: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          emotion?: string | null
          hidden?: boolean
          id?: string
          kind: string
          media_path?: string | null
          memory_date?: string | null
          owner_id: string
          privacy?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          emotion?: string | null
          hidden?: boolean
          id?: string
          kind?: string
          media_path?: string | null
          memory_date?: string | null
          owner_id?: string
          privacy?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      member_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id?: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      memorials: {
        Row: {
          biography: string | null
          birth_date: string | null
          birthplace: string | null
          cover_path: string | null
          created_at: string
          death_date: string | null
          epitaph: string | null
          full_name: string
          id: string
          owner_id: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          biography?: string | null
          birth_date?: string | null
          birthplace?: string | null
          cover_path?: string | null
          created_at?: string
          death_date?: string | null
          epitaph?: string | null
          full_name: string
          id?: string
          owner_id: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          biography?: string | null
          birth_date?: string | null
          birthplace?: string | null
          cover_path?: string | null
          created_at?: string
          death_date?: string | null
          epitaph?: string | null
          full_name?: string
          id?: string
          owner_id?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      memories: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          media_path: string | null
          memorial_id: string
          memory_date: string | null
          owner_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          media_path?: string | null
          memorial_id: string
          memory_date?: string | null
          owner_id: string
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          media_path?: string | null
          memorial_id?: string
          memory_date?: string | null
          owner_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "memories_memorial_id_fkey"
            columns: ["memorial_id"]
            isOneToOne: false
            referencedRelation: "memorials"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          memory_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          memory_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          memory_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_comments_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "life_memories"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_likes: {
        Row: {
          created_at: string
          memory_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          memory_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          memory_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_likes_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "life_memories"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_translations: {
        Row: {
          body: string | null
          created_at: string
          language: string
          memory_id: string
          source_updated_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          language: string
          memory_id: string
          source_updated_at: string
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          language?: string
          memory_id?: string
          source_updated_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_translations_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "life_memories"
            referencedColumns: ["id"]
          },
        ]
      }
      message_pushes: {
        Row: {
          created_at: string
          message_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          message_id: string
        }
        Update: {
          created_at?: string
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_pushes_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reports: {
        Row: {
          created_at: string
          id: string
          message_id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          reason: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_kind: string | null
          attachment_path: string | null
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_kind?: string | null
          attachment_path?: string | null
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Update: {
          attachment_kind?: string | null
          attachment_path?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          archived_at: string | null
          avatar_url: string | null
          bio: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          date_of_death: string | null
          display_name: string | null
          email: string | null
          full_name: string | null
          id: string
          last_active_at: string
          preferred_language: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          date_of_death?: string | null
          display_name?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          last_active_at?: string
          preferred_language?: string
          status?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          date_of_death?: string | null
          display_name?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          last_active_at?: string
          preferred_language?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_devices: {
        Row: {
          created_at: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_conversation_members: {
        Args: { _conversation: string; _member_ids: string[] }
        Returns: number
      }
      admin_message_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          attachment_kind: string
          attachment_path: string
          created_at: string
          id: string
          message_body: string
          message_id: string
          reason: string
          reporter_name: string
          sender_name: string
          status: string
        }[]
      }
      admin_set_admin: {
        Args: { _make_admin: boolean; _user_id: string }
        Returns: undefined
      }
      can_message_member: {
        Args: { _me: string; _other: string }
        Returns: boolean
      }
      can_view_media: { Args: { _path: string }; Returns: boolean }
      claim_message_push: {
        Args: { _message: string; _sender: string }
        Returns: {
          body: string
          conversation_id: string
          group_title: string
          is_group: boolean
          sender_id: string
          sender_name: string
          token: string
        }[]
      }
      community_feed: {
        Args: { _before?: string; _limit?: number }
        Returns: {
          author_avatar: string
          author_country: string
          author_name: string
          body: string
          comment_count: number
          created_at: string
          emotion: string
          id: string
          kind: string
          like_count: number
          liked_by_me: boolean
          media_path: string
          memory_date: string
          owner_id: string
          title: string
        }[]
      }
      conversation_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          is_group: boolean
          last_body: string
          last_message_at: string
          last_sender_id: string
          last_sender_name: string
          member_count: number
          other_avatar: string
          other_id: string
          other_name: string
          title: string
          unread_count: number
        }[]
      }
      conversation_member_list: {
        Args: { _conversation: string }
        Returns: {
          avatar_path: string
          full_name: string
          user_id: string
        }[]
      }
      conversation_messages: {
        Args: { _before?: string; _conversation: string; _limit?: number }
        Returns: {
          attachment_kind: string
          attachment_path: string
          body: string
          created_at: string
          id: string
          sender_avatar: string
          sender_id: string
          sender_name: string
        }[]
      }
      has_public_memories: { Args: { _owner: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_member: { Args: { _user_id: string }; Returns: boolean }
      is_legacy_contact: { Args: { _owner: string }; Returns: boolean }
      is_living_community_profile: {
        Args: { _archived: string; _death: string; _status: string }
        Returns: boolean
      }
      is_living_member: { Args: { _id: string }; Returns: boolean }
      is_public_memory: { Args: { _id: string }; Returns: boolean }
      is_verified_archived: { Args: { _person: string }; Returns: boolean }
      leave_conversation: {
        Args: { _conversation: string }
        Returns: undefined
      }
      living_lives: {
        Args: { _limit?: number }
        Returns: {
          avatar_path: string
          country: string
          first_year: number
          full_name: string
          id: string
          last_shared: string
          last_year: number
          member_since: string
          public_count: number
        }[]
      }
      mark_conversation_read: {
        Args: { _conversation: string }
        Returns: undefined
      }
      members_blocked: { Args: { _a: string; _b: string }; Returns: boolean }
      memory_comment_list: {
        Args: { _memory: string }
        Returns: {
          author_avatar: string
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
        }[]
      }
      message_preview: {
        Args: { _body: string; _kind: string }
        Returns: string
      }
      messageable_members: {
        Args: { _limit?: number; _search?: string }
        Returns: {
          avatar_path: string
          country: string
          full_name: string
          id: string
        }[]
      }
      my_death_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          date_of_death: string
          id: string
          review_note: string
          status: string
          subject_full_name: string
        }[]
      }
      public_member: {
        Args: { _id: string }
        Returns: {
          avatar_path: string
          bio: string
          country: string
          full_name: string
          id: string
          member_since: string
          status: string
        }[]
      }
      register_push_device: {
        Args: { _platform: string; _token: string }
        Returns: undefined
      }
      remove_push_device: { Args: { _token: string }; Returns: undefined }
      report_memory: {
        Args: { _memory_id: string; _reason: string }
        Returns: undefined
      }
      report_message: {
        Args: { _message_id: string; _reason: string }
        Returns: undefined
      }
      resolve_content_report: {
        Args: { _hide_memory: boolean; _report_id: string }
        Returns: undefined
      }
      resolve_message_report: {
        Args: { _remove_message: boolean; _report_id: string }
        Returns: undefined
      }
      review_death_report: {
        Args: { _approve: boolean; _note: string; _report_id: string }
        Returns: undefined
      }
      send_message: {
        Args: {
          _attachment_kind?: string
          _attachment_path?: string
          _body: string
          _conversation: string
        }
        Returns: string
      }
      set_archive_published: {
        Args: { _entry_id: string; _published: boolean }
        Returns: undefined
      }
      set_memory_hidden: {
        Args: { _hidden: boolean; _memory_id: string }
        Returns: undefined
      }
      start_conversation: {
        Args: { _is_group?: boolean; _member_ids: string[]; _title?: string }
        Returns: string
      }
      submit_death_report: {
        Args: {
          _date_of_death: string
          _email: string
          _full_name: string
          _notes: string
          _proof_path: string
          _relationship: string
        }
        Returns: string
      }
      user_conversation_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
