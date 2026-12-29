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
      campaigns: {
        Row: {
          ad_spend_inr: number
          channel: string
          code: string
          created_at: string
          ebook_id: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          ad_spend_inr?: number
          channel: string
          code: string
          created_at?: string
          ebook_id?: string | null
          id?: string
          name: string
        }
        Update: {
          ad_spend_inr?: number
          channel?: string
          code?: string
          created_at?: string
          ebook_id?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
        ]
      }
      ebook_projects: {
        Row: {
          approved_at: string | null
          audience: string
          cover_url: string | null
          created_at: string
          draft: string
          id: string
          outline: string
          review_notes: string
          stage: string
          title: string
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          audience?: string
          cover_url?: string | null
          created_at?: string
          draft?: string
          id?: string
          outline?: string
          review_notes?: string
          stage?: string
          title: string
          topic?: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          audience?: string
          cover_url?: string | null
          created_at?: string
          draft?: string
          id?: string
          outline?: string
          review_notes?: string
          stage?: string
          title?: string
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      ebooks: {
        Row: {
          author: string
          category: string
          cover_url: string | null
          created_at: string
          description: string
          discount_percent: number
          id: string
          is_demo: boolean
          is_featured: boolean
          pdf_path: string | null
          price_inr: number
          sales_count: number
          sample_path: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          discount_percent?: number
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          pdf_path?: string | null
          price_inr: number
          sales_count?: number
          sample_path?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          discount_percent?: number
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          pdf_path?: string | null
          price_inr?: number
          sales_count?: number
          sample_path?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          ebook_id: string | null
          id: string
          order_id: string
          price_inr: number
          title: string
        }
        ComputedFields: never
        Insert: {
          ebook_id?: string | null
          id?: string
          order_id: string
          price_inr: number
          title: string
        }
        Update: {
          ebook_id?: string | null
          id?: string
          order_id?: string
          price_inr?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          campaign_code: string | null
          created_at: string
          email: string | null
          id: string
          paid_at: string | null
          payment_reference: string | null
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          refunded_at: string | null
          status: string
          total_inr: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_code?: string | null
          created_at?: string
          email?: string | null
          id?: string
          paid_at?: string | null
          payment_reference?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          refunded_at?: string | null
          status?: string
          total_inr: number
          user_id: string
        }
        Update: {
          campaign_code?: string | null
          created_at?: string
          email?: string | null
          id?: string
          paid_at?: string | null
          payment_reference?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          refunded_at?: string | null
          status?: string
          total_inr?: number
          user_id?: string
        }
        Relationships: []
      }
      page_events: {
        Row: {
          campaign_code: string | null
          created_at: string
          ebook_id: string | null
          event_type: string
          id: number
          session_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          campaign_code?: string | null
          created_at?: string
          ebook_id?: string | null
          event_type: string
          id?: never
          session_id: string
          source?: string
        }
        Update: {
          campaign_code?: string | null
          created_at?: string
          ebook_id?: string | null
          event_type?: string
          id?: never
          session_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_events_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          body: string
          created_at: string
          display_name: string
          ebook_id: string
          id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          display_name: string
          ebook_id: string
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          display_name?: string
          ebook_id?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_ebook_id_fkey"
            columns: ["ebook_id"]
            isOneToOne: false
            referencedRelation: "ebooks"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          id: boolean
          store_name: string
          support_email: string
          tagline: string
          updated_at: string
          upi_id: string
          upi_payee_name: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          store_name?: string
          support_email?: string
          tagline?: string
          updated_at?: string
          upi_id?: string
          upi_payee_name?: string
          whatsapp_number?: string
        }
        Update: {
          id?: boolean
          store_name?: string
          support_email?: string
          tagline?: string
          updated_at?: string
          upi_id?: string
          upi_payee_name?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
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
      admin_stats: { Args: { _days?: number }; Returns: Json }
      confirm_order: { Args: { _order_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      refund_order: { Args: { _order_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
