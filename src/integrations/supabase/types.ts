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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_completions: {
        Row: {
          activity_key: string
          created_at: string
          day: string
          id: string
          kind: string
          minutes: number
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          activity_key: string
          created_at?: string
          day: string
          id?: string
          kind: string
          minutes?: number
          user_id: string
          xp: number
        }
        Update: {
          activity_key?: string
          created_at?: string
          day?: string
          id?: string
          kind?: string
          minutes?: number
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "activity_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_progress: {
        Row: {
          best_score: number
          game: string
          missions_completed: number
          stage: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          best_score?: number
          game: string
          missions_completed?: number
          stage?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          best_score?: number
          game?: string
          missions_completed?: number
          stage?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_scores: {
        Row: {
          created_at: string
          game: string
          id: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game: string
          id?: string
          score: number
          user_id: string
        }
        Update: {
          created_at?: string
          game?: string
          id?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "study_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_consents: {
        Row: {
          approved_at: string | null
          created_at: string
          expires_at: string | null
          parent_email: string
          policy_version: string
          token_hash: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          expires_at?: string | null
          parent_email: string
          policy_version?: string
          token_hash?: string | null
          user_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          expires_at?: string | null
          parent_email?: string
          policy_version?: string
          token_hash?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      path_progress: {
        Row: {
          completed_at: string
          step_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          step_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          step_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "path_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      personalized_examples: {
        Row: {
          example: string
          interest_key: string
          user_id: string
          word_id: string
        }
        ComputedFields: never
        Insert: {
          example: string
          interest_key: string
          user_id: string
          word_id: string
        }
        Update: {
          example?: string
          interest_key?: string
          user_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personalized_examples_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personalized_examples_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age_band: string | null
          chapter: string
          consent_status: string
          created_at: string
          daily_goal: number
          id: string
          interests: string[]
          nickname: string | null
          onboarded: boolean
          reminder_on: boolean
          reminder_seen: string | null
          reminder_time: string | null
          show_on_boards: boolean
          speaking_paused_until: string | null
          track: string
        }
        ComputedFields: never
        Insert: {
          age_band?: string | null
          chapter?: string
          consent_status?: string
          created_at?: string
          daily_goal?: number
          id: string
          interests?: string[]
          nickname?: string | null
          onboarded?: boolean
          reminder_on?: boolean
          reminder_seen?: string | null
          reminder_time?: string | null
          show_on_boards?: boolean
          speaking_paused_until?: string | null
          track?: string
        }
        Update: {
          age_band?: string | null
          chapter?: string
          consent_status?: string
          created_at?: string
          daily_goal?: number
          id?: string
          interests?: string[]
          nickname?: string | null
          onboarded?: boolean
          reminder_on?: boolean
          reminder_seen?: string | null
          reminder_time?: string | null
          show_on_boards?: boolean
          speaking_paused_until?: string | null
          track?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          body: string
          glossary: NonNullable<Json>
          id: string
          level: number
          picture: string
          position: number
          questions: NonNullable<Json>
          title: string
          title_zh: string
        }
        ComputedFields: never
        Insert: {
          body: string
          glossary?: NonNullable<Json>
          id: string
          level: number
          picture: string
          position: number
          questions?: NonNullable<Json>
          title: string
          title_zh: string
        }
        Update: {
          body?: string
          glossary?: NonNullable<Json>
          id?: string
          level?: number
          picture?: string
          position?: number
          questions?: NonNullable<Json>
          title?: string
          title_zh?: string
        }
        Relationships: []
      }
      study_groups: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_groups_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      word_reviews: {
        Row: {
          attempts: number
          correct: boolean
          due_date: string
          half_life: number | null
          last_reviewed: string | null
          last_strong_day: string | null
          misses: number
          recall_count: number
          recall_ms: number
          reviewed_at: string | null
          stage: number
          strong_days: number
          user_id: string
          word_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          correct?: boolean
          due_date: string
          half_life?: number | null
          last_reviewed?: string | null
          last_strong_day?: string | null
          misses?: number
          recall_count?: number
          recall_ms?: number
          reviewed_at?: string | null
          stage?: number
          strong_days?: number
          user_id: string
          word_id: string
        }
        Update: {
          attempts?: number
          correct?: boolean
          due_date?: string
          half_life?: number | null
          last_reviewed?: string | null
          last_strong_day?: string | null
          misses?: number
          recall_count?: number
          recall_ms?: number
          reviewed_at?: string | null
          stage?: number
          strong_days?: number
          user_id?: string
          word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "word_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "word_reviews_word_id_fkey"
            columns: ["word_id"]
            isOneToOne: false
            referencedRelation: "words"
            referencedColumns: ["id"]
          },
        ]
      }
      word_sets: {
        Row: {
          description: string
          id: string
          title: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          description: string
          id: string
          title: string
          topic: string
        }
        Update: {
          description?: string
          id?: string
          title?: string
          topic?: string
        }
        Relationships: []
      }
      words: {
        Row: {
          antonyms: string[]
          cloze: string | null
          collocations: string[]
          difficulty: number | null
          example: string
          gloss: string
          id: string
          ipa: string | null
          meaning: string
          part: string
          picture: string | null
          position: number
          say: string | null
          synonyms: string[]
          usage_tip: string | null
          word: string
          word_set_id: string
        }
        ComputedFields: never
        Insert: {
          antonyms?: string[]
          cloze?: string | null
          collocations?: string[]
          difficulty?: number | null
          example: string
          gloss: string
          id: string
          ipa?: string | null
          meaning: string
          part: string
          picture?: string | null
          position: number
          say?: string | null
          synonyms?: string[]
          usage_tip?: string | null
          word: string
          word_set_id: string
        }
        Update: {
          antonyms?: string[]
          cloze?: string | null
          collocations?: string[]
          difficulty?: number | null
          example?: string
          gloss?: string
          id?: string
          ipa?: string | null
          meaning?: string
          part?: string
          picture?: string | null
          position?: number
          say?: string | null
          synonyms?: string[]
          usage_tip?: string | null
          word?: string
          word_set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "words_word_set_id_fkey"
            columns: ["word_set_id"]
            isOneToOne: false
            referencedRelation: "word_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      writing_attempts: {
        Row: {
          body: string
          created_at: string
          feedback: Json | null
          id: string
          previous_id: string | null
          status: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          feedback?: Json | null
          id?: string
          previous_id?: string | null
          status?: string
          task_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          feedback?: Json | null
          id?: string
          previous_id?: string | null
          status?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "writing_attempts_previous_id_fkey"
            columns: ["previous_id"]
            isOneToOne: false
            referencedRelation: "writing_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "writing_attempts_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "writing_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "writing_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      writing_tasks: {
        Row: {
          format: string
          id: string
          prompt: string
          title: string
        }
        ComputedFields: never
        Insert: {
          format: string
          id: string
          prompt: string
          title: string
        }
        Update: {
          format?: string
          id?: string
          prompt?: string
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      award_learning: {
        Args: {
          p_key: string
          p_kind: string
          p_minutes: number
          p_user: string
        }
        Returns: number
      }
      confirm_parent: {
        Args: { p_approve: boolean; p_hash: string }
        Returns: boolean
      }
      leaderboard: {
        Args: { p_board: string; p_group?: string }
        Returns: Json
      }
      learner_eligible: { Args: Record<PropertyKey, never>; Returns: boolean }
      learning_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      my_group_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      record_game_progress: {
        Args: {
          p_game: string
          p_score: number
          p_stage: number
          p_user: string
          p_won: boolean
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
