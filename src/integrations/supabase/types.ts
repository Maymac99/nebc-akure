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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          church_address: string | null
          church_name: string
          from_name: string
          google_mail_enabled: boolean
          id: number
          social_links: Json
          telegram_bot_token: string | null
          telegram_chat_id: string | null
          termii_api_key: string | null
          termii_sender_id: string | null
          updated_at: string
          whatsapp_api_key: string | null
          whatsapp_gateway_url: string | null
          whatsapp_session_id: string | null
        }
        Insert: {
          church_address?: string | null
          church_name?: string
          from_name?: string
          google_mail_enabled?: boolean
          id?: number
          social_links?: Json
          telegram_bot_token?: string | null
          telegram_chat_id?: string | null
          termii_api_key?: string | null
          termii_sender_id?: string | null
          updated_at?: string
          whatsapp_api_key?: string | null
          whatsapp_gateway_url?: string | null
          whatsapp_session_id?: string | null
        }
        Update: {
          church_address?: string | null
          church_name?: string
          from_name?: string
          google_mail_enabled?: boolean
          id?: number
          social_links?: Json
          telegram_bot_token?: string | null
          telegram_chat_id?: string | null
          termii_api_key?: string | null
          termii_sender_id?: string | null
          updated_at?: string
          whatsapp_api_key?: string | null
          whatsapp_gateway_url?: string | null
          whatsapp_session_id?: string | null
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          created_at: string
          id: string
          member_id: string | null
          member_kind: string
          session_id: string
          status: string
          updated_at: string
          visitor_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          member_id?: string | null
          member_kind?: string
          session_id: string
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string | null
          member_kind?: string
          session_id?: string
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "attendance_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_sessions: {
        Row: {
          adult_count: number
          children_count: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          occurs_on: string
          online_count: number
          teen_count: number
          title: string
          updated_at: string
          youth_count: number
        }
        Insert: {
          adult_count?: number
          children_count?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          occurs_on: string
          online_count?: number
          teen_count?: number
          title: string
          updated_at?: string
          youth_count?: number
        }
        Update: {
          adult_count?: number
          children_count?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          occurs_on?: string
          online_count?: number
          teen_count?: number
          title?: string
          updated_at?: string
          youth_count?: number
        }
        Relationships: []
      }
      automation_run_steps: {
        Row: {
          executed_at: string
          id: string
          message: string | null
          node_id: string
          node_kind: Database["public"]["Enums"]["channel_kind"]
          payload: Json | null
          run_id: string
          status: Database["public"]["Enums"]["step_status"]
        }
        Insert: {
          executed_at?: string
          id?: string
          message?: string | null
          node_id: string
          node_kind: Database["public"]["Enums"]["channel_kind"]
          payload?: Json | null
          run_id: string
          status: Database["public"]["Enums"]["step_status"]
        }
        Update: {
          executed_at?: string
          id?: string
          message?: string | null
          node_id?: string
          node_kind?: Database["public"]["Enums"]["channel_kind"]
          payload?: Json | null
          run_id?: string
          status?: Database["public"]["Enums"]["step_status"]
        }
        Relationships: [
          {
            foreignKeyName: "automation_run_steps_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "automation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          automation_id: string
          completed_at: string | null
          current_node_id: string | null
          id: string
          last_error: string | null
          member_id: string
          resume_at: string | null
          started_at: string
          status: Database["public"]["Enums"]["run_status"]
          trigger_year: number
        }
        Insert: {
          automation_id: string
          completed_at?: string | null
          current_node_id?: string | null
          id?: string
          last_error?: string | null
          member_id: string
          resume_at?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["run_status"]
          trigger_year: number
        }
        Update: {
          automation_id?: string
          completed_at?: string | null
          current_node_id?: string | null
          id?: string
          last_error?: string | null
          member_id?: string
          resume_at?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["run_status"]
          trigger_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          enabled: boolean
          graph: Json
          id: string
          name: string
          trigger_kind: Database["public"]["Enums"]["trigger_kind"]
          trigger_offset_days: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          enabled?: boolean
          graph?: Json
          id?: string
          name: string
          trigger_kind: Database["public"]["Enums"]["trigger_kind"]
          trigger_offset_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          enabled?: boolean
          graph?: Json
          id?: string
          name?: string
          trigger_kind?: Database["public"]["Enums"]["trigger_kind"]
          trigger_offset_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      campaign_recipients: {
        Row: {
          campaign_id: string
          error: string | null
          id: string
          member_id: string
          sent_at: string | null
          status: Database["public"]["Enums"]["recipient_status"]
        }
        Insert: {
          campaign_id: string
          error?: string | null
          id?: string
          member_id: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["recipient_status"]
        }
        Update: {
          campaign_id?: string
          error?: string | null
          id?: string
          member_id?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["recipient_status"]
        }
        Relationships: [
          {
            foreignKeyName: "campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          audience: Json
          channel: Database["public"]["Enums"]["campaign_channel"]
          completed_at: string | null
          content: Json
          created_at: string
          created_by: string | null
          failed_count: number
          from_name: string | null
          id: string
          last_error: string | null
          name: string
          scheduled_at: string | null
          sent_count: number
          started_at: string | null
          status: Database["public"]["Enums"]["campaign_status"]
          total_recipients: number
          updated_at: string
        }
        Insert: {
          audience?: Json
          channel: Database["public"]["Enums"]["campaign_channel"]
          completed_at?: string | null
          content?: Json
          created_at?: string
          created_by?: string | null
          failed_count?: number
          from_name?: string | null
          id?: string
          last_error?: string | null
          name: string
          scheduled_at?: string | null
          sent_count?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          audience?: Json
          channel?: Database["public"]["Enums"]["campaign_channel"]
          completed_at?: string | null
          content?: Json
          created_at?: string
          created_by?: string | null
          failed_count?: number
          from_name?: string | null
          id?: string
          last_error?: string | null
          name?: string
          scheduled_at?: string | null
          sent_count?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          total_recipients?: number
          updated_at?: string
        }
        Relationships: []
      }
      members: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          department: string | null
          email: string | null
          first_name: string
          full_name: string
          gender: Database["public"]["Enums"]["member_gender"]
          id: string
          marital_status: string | null
          membership_class: string | null
          notes: string | null
          phone: string | null
          tags: string[]
          unit: string | null
          updated_at: string
          wedding_anniversary: string | null
          workplace: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          department?: string | null
          email?: string | null
          first_name: string
          full_name: string
          gender?: Database["public"]["Enums"]["member_gender"]
          id?: string
          marital_status?: string | null
          membership_class?: string | null
          notes?: string | null
          phone?: string | null
          tags?: string[]
          unit?: string | null
          updated_at?: string
          wedding_anniversary?: string | null
          workplace?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          department?: string | null
          email?: string | null
          first_name?: string
          full_name?: string
          gender?: Database["public"]["Enums"]["member_gender"]
          id?: string
          marital_status?: string | null
          membership_class?: string | null
          notes?: string | null
          phone?: string | null
          tags?: string[]
          unit?: string | null
          updated_at?: string
          wedding_anniversary?: string | null
          workplace?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      user_google_tokens: {
        Row: {
          access_token: string
          created_at: string
          email: string | null
          expiry: string
          refresh_token: string
          scope: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          email?: string | null
          expiry: string
          refresh_token: string
          scope?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          email?: string | null
          expiry?: string
          refresh_token?: string
          scope?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visitors: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          email: string | null
          first_session_id: string | null
          full_name: string
          gender: string | null
          id: string
          phone: string | null
          promoted_member_id: string | null
          purpose: string | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          first_session_id?: string | null
          full_name: string
          gender?: string | null
          id?: string
          phone?: string | null
          promoted_member_id?: string | null
          purpose?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          first_session_id?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          phone?: string | null
          promoted_member_id?: string | null
          purpose?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "visitors_first_session_id_fkey"
            columns: ["first_session_id"]
            isOneToOne: false
            referencedRelation: "attendance_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitors_promoted_member_id_fkey"
            columns: ["promoted_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "ushering_head" | "visitation" | "first_timer_lead"
      campaign_channel: "sms" | "email"
      campaign_status:
        | "draft"
        | "scheduled"
        | "sending"
        | "completed"
        | "failed"
        | "canceled"
      channel_kind: "sms" | "email" | "telegram" | "wait"
      member_gender: "male" | "female" | "unspecified"
      recipient_status: "pending" | "sent" | "failed" | "skipped"
      run_status: "pending" | "running" | "completed" | "failed" | "cancelled"
      step_status: "success" | "failed" | "skipped"
      trigger_kind: "birthday" | "anniversary"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "ushering_head", "visitation", "first_timer_lead"],
      campaign_channel: ["sms", "email"],
      campaign_status: [
        "draft",
        "scheduled",
        "sending",
        "completed",
        "failed",
        "canceled",
      ],
      channel_kind: ["sms", "email", "telegram", "wait"],
      member_gender: ["male", "female", "unspecified"],
      recipient_status: ["pending", "sent", "failed", "skipped"],
      run_status: ["pending", "running", "completed", "failed", "cancelled"],
      step_status: ["success", "failed", "skipped"],
      trigger_kind: ["birthday", "anniversary"],
    },
  },
} as const
