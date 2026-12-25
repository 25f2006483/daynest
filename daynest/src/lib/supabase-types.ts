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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          category: string
          created_at: string
          id: string
          log_date: string
          minutes: number | null
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          log_date: string
          minutes?: number | null
          name: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          log_date?: string
          minutes?: number | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          done_on: string | null
          event_date: string
          id: string
          kind: string
          notes: string
          start_time: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_on?: string | null
          event_date: string
          id?: string
          kind?: string
          notes?: string
          start_time?: string | null
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          done_on?: string | null
          event_date?: string
          id?: string
          kind?: string
          notes?: string
          start_time?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      goal_steps: {
        Row: {
          completed_on: string | null
          created_at: string
          due_date: string | null
          goal_id: string
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_on?: string | null
          created_at?: string
          due_date?: string | null
          goal_id: string
          id?: string
          title: string
          user_id?: string
        }
        Update: {
          completed_on?: string | null
          created_at?: string
          due_date?: string | null
          goal_id?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_steps_goal_id_user_id_fkey"
            columns: ["goal_id", "user_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      goals: {
        Row: {
          archived: boolean
          area: string
          completed_on: string | null
          created_at: string
          horizon: string
          id: string
          target_date: string | null
          title: string
          user_id: string
          why: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          area?: string
          completed_on?: string | null
          created_at?: string
          horizon?: string
          id?: string
          target_date?: string | null
          title: string
          user_id?: string
          why?: string
        }
        Update: {
          archived?: boolean
          area?: string
          completed_on?: string | null
          created_at?: string
          horizon?: string
          id?: string
          target_date?: string | null
          title?: string
          user_id?: string
          why?: string
        }
        Relationships: []
      }
      habit_logs: {
        Row: {
          habit_id: string
          id: string
          log_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          habit_id: string
          id?: string
          log_date: string
          user_id?: string
        }
        Update: {
          habit_id?: string
          id?: string
          log_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_id_user_id_fkey"
            columns: ["habit_id", "user_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      habits: {
        Row: {
          created_at: string
          days: number[]
          frequency: string
          id: string
          name: string
          tone: string
          user_id: string
          weekly_target: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number[]
          frequency?: string
          id?: string
          name: string
          tone?: string
          user_id?: string
          weekly_target?: number
        }
        Update: {
          created_at?: string
          days?: number[]
          frequency?: string
          id?: string
          name?: string
          tone?: string
          user_id?: string
          weekly_target?: number
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          body: string
          category: string
          created_at: string
          entry_date: string
          gratitude: string
          id: string
          image_path: string | null
          is_favorite: boolean
          mood: number | null
          prompt: string
          tags: string[]
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category?: string
          created_at?: string
          entry_date: string
          gratitude?: string
          id?: string
          image_path?: string | null
          is_favorite?: boolean
          mood?: number | null
          prompt?: string
          tags?: string[]
          title?: string
          user_id?: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          entry_date?: string
          gratitude?: string
          id?: string
          image_path?: string | null
          is_favorite?: boolean
          mood?: number | null
          prompt?: string
          tags?: string[]
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      memories: {
        Row: {
          caption: string
          created_at: string
          id: string
          image_path: string | null
          memory_date: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          image_path?: string | null
          memory_date: string
          title: string
          user_id?: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          image_path?: string | null
          memory_date?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      reflections: {
        Row: {
          body: string
          created_at: string
          id: string
          month: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          month: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          month?: string
          user_id?: string
        }
        Relationships: []
      }
      routine_step_logs: {
        Row: {
          id: string
          log_date: string
          step_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          log_date: string
          step_id: string
          user_id?: string
        }
        Update: {
          id?: string
          log_date?: string
          step_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_step_logs_step_id_user_id_fkey"
            columns: ["step_id", "user_id"]
            isOneToOne: false
            referencedRelation: "routine_steps"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      routine_steps: {
        Row: {
          created_at: string
          id: string
          routine_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          routine_id: string
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          routine_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_steps_routine_id_user_id_fkey"
            columns: ["routine_id", "user_id"]
            isOneToOne: false
            referencedRelation: "routines"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      routines: {
        Row: {
          created_at: string
          id: string
          name: string
          time_of_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          time_of_day?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          time_of_day?: string
          user_id?: string
        }
        Relationships: []
      }
      study_sessions: {
        Row: {
          completed: boolean
          created_at: string
          id: string
          minutes: number
          note: string
          planned: boolean
          session_date: string
          start_time: string | null
          subject_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          created_at?: string
          id?: string
          minutes: number
          note?: string
          planned?: boolean
          session_date: string
          start_time?: string | null
          subject_id?: string | null
          user_id?: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          id?: string
          minutes?: number
          note?: string
          planned?: boolean
          session_date?: string
          start_time?: string | null
          subject_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_subject_id_user_id_fkey"
            columns: ["subject_id", "user_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      study_tasks: {
        Row: {
          completed_on: string | null
          created_at: string
          due_date: string | null
          id: string
          subject_id: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_on?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          subject_id?: string | null
          title: string
          user_id?: string
        }
        Update: {
          completed_on?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          subject_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_tasks_subject_id_user_id_fkey"
            columns: ["subject_id", "user_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string
          id: string
          name: string
          tone: string
          user_id: string
          weekly_target_minutes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          tone?: string
          user_id?: string
          weekly_target_minutes?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          tone?: string
          user_id?: string
          weekly_target_minutes?: number
        }
        Relationships: []
      }
      topics: {
        Row: {
          chapter: string
          completed_on: string | null
          created_at: string
          id: string
          subject_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter?: string
          completed_on?: string | null
          created_at?: string
          id?: string
          subject_id: string
          title: string
          user_id?: string
        }
        Update: {
          chapter?: string
          completed_on?: string | null
          created_at?: string
          id?: string
          subject_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_subject_id_user_id_fkey"
            columns: ["subject_id", "user_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      user_settings: {
        Row: {
          cover_path: string | null
          dashboard: Json | null
          date_format: string
          display_name: string | null
          home_reminders: boolean
          notify_browser: boolean
          sleep_goal: number
          study_goal_minutes: number
          study_week_goal_minutes: number
          theme: string
          timezone: string
          user_id: string
          water_goal: number
          water_goal_ml: number
          week_starts_on: number
        }
        ComputedFields: never
        Insert: {
          cover_path?: string | null
          dashboard?: Json | null
          date_format?: string
          display_name?: string | null
          home_reminders?: boolean
          notify_browser?: boolean
          sleep_goal?: number
          study_goal_minutes?: number
          study_week_goal_minutes?: number
          theme?: string
          timezone?: string
          user_id?: string
          water_goal?: number
          water_goal_ml?: number
          week_starts_on?: number
        }
        Update: {
          cover_path?: string | null
          dashboard?: Json | null
          date_format?: string
          display_name?: string | null
          home_reminders?: boolean
          notify_browser?: boolean
          sleep_goal?: number
          study_goal_minutes?: number
          study_week_goal_minutes?: number
          theme?: string
          timezone?: string
          user_id?: string
          water_goal?: number
          water_goal_ml?: number
          week_starts_on?: number
        }
        Relationships: []
      }
      vision_boards: {
        Row: {
          category: string
          created_at: string
          goal_id: string | null
          id: string
          intention: string
          layout: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          goal_id?: string | null
          id?: string
          intention?: string
          layout?: string
          title: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          goal_id?: string | null
          id?: string
          intention?: string
          layout?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vision_boards_goal_id_user_id_fkey"
            columns: ["goal_id", "user_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      vision_items: {
        Row: {
          board_id: string
          created_at: string
          id: string
          image_path: string | null
          kind: string
          note: string
          position: number
          tone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          created_at?: string
          id?: string
          image_path?: string | null
          kind?: string
          note?: string
          position?: number
          tone?: string
          user_id?: string
        }
        Update: {
          board_id?: string
          created_at?: string
          id?: string
          image_path?: string | null
          kind?: string
          note?: string
          position?: number
          tone?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vision_items_board_id_user_id_fkey"
            columns: ["board_id", "user_id"]
            isOneToOne: false
            referencedRelation: "vision_boards"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      wellness_logs: {
        Row: {
          bedtime: string | null
          energy: number | null
          id: string
          log_date: string
          mood: number | null
          movement_minutes: number | null
          note: string
          sleep_hours: number | null
          steps: number | null
          user_id: string
          wake_time: string | null
          water_glasses: number
          water_ml: number
        }
        ComputedFields: never
        Insert: {
          bedtime?: string | null
          energy?: number | null
          id?: string
          log_date: string
          mood?: number | null
          movement_minutes?: number | null
          note?: string
          sleep_hours?: number | null
          steps?: number | null
          user_id?: string
          wake_time?: string | null
          water_glasses?: number
          water_ml?: number
        }
        Update: {
          bedtime?: string | null
          energy?: number | null
          id?: string
          log_date?: string
          mood?: number | null
          movement_minutes?: number | null
          note?: string
          sleep_hours?: number | null
          steps?: number | null
          user_id?: string
          wake_time?: string | null
          water_glasses?: number
          water_ml?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined }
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
