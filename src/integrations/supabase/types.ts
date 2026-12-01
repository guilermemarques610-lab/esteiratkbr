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
      analytics_events: {
        Row: {
          created_at: string
          event_key: string | null
          id: number
          name: string
          order_id: string | null
          path: string | null
          session_id: string
          source: string
          value: number | null
        }
        Insert: {
          created_at?: string
          event_key?: string | null
          id?: number
          name: string
          order_id?: string | null
          path?: string | null
          session_id: string
          source?: string
          value?: number | null
        }
        Update: {
          created_at?: string
          event_key?: string | null
          id?: number
          name?: string
          order_id?: string | null
          path?: string | null
          session_id?: string
          source?: string
          value?: number | null
        }
        Relationships: []
      }
      analytics_sessions: {
        Row: {
          attribution: Json
          browser: string | null
          city: string | null
          country: string | null
          created_at: string
          device: string | null
          entry_path: string | null
          is_bot: boolean
          is_test: boolean
          last_seen: string
          max_scroll: number
          max_stage: string
          referrer: string | null
          region: string | null
          seconds: number
          session_id: string
          stage_rank: number
          ttclid: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_source: string | null
          visitor_id: string | null
        }
        Insert: {
          attribution?: Json
          browser?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          entry_path?: string | null
          is_bot?: boolean
          is_test?: boolean
          last_seen?: string
          max_scroll?: number
          max_stage?: string
          referrer?: string | null
          region?: string | null
          seconds?: number
          session_id: string
          stage_rank?: number
          ttclid?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_source?: string | null
          visitor_id?: string | null
        }
        Update: {
          attribution?: Json
          browser?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          entry_path?: string | null
          is_bot?: boolean
          is_test?: boolean
          last_seen?: string
          max_scroll?: number
          max_stage?: string
          referrer?: string | null
          region?: string | null
          seconds?: number
          session_id?: string
          stage_rank?: number
          ttclid?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_source?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      email_queue: {
        Row: {
          body: string
          created_at: string
          error: string | null
          id: string
          order_id: string | null
          send_at: string
          sent_at: string | null
          status: string
          subject: string
          template_id: string | null
          to_email: string
        }
        Insert: {
          body: string
          created_at?: string
          error?: string | null
          id?: string
          order_id?: string | null
          send_at?: string
          sent_at?: string | null
          status?: string
          subject: string
          template_id?: string | null
          to_email: string
        }
        Update: {
          body?: string
          created_at?: string
          error?: string | null
          id?: string
          order_id?: string | null
          send_at?: string
          sent_at?: string | null
          status?: string
          subject?: string
          template_id?: string | null
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_queue_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_queue_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          accent_color: string
          alt_link_text: string
          body: string
          button_text: string
          button_url: string
          created_at: string
          delay_hours: number
          enabled: boolean
          highlight: string
          id: string
          is_default: boolean
          name: string
          position: number
          product_id: string | null
          reply_to: string | null
          sender_email: string | null
          sender_name: string
          signature: string
          subject: string
          title: string
          updated_at: string
        }
        Insert: {
          accent_color?: string
          alt_link_text?: string
          body: string
          button_text?: string
          button_url?: string
          created_at?: string
          delay_hours?: number
          enabled?: boolean
          highlight?: string
          id?: string
          is_default?: boolean
          name: string
          position?: number
          product_id?: string | null
          reply_to?: string | null
          sender_email?: string | null
          sender_name?: string
          signature?: string
          subject: string
          title?: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          alt_link_text?: string
          body?: string
          button_text?: string
          button_url?: string
          created_at?: string
          delay_hours?: number
          enabled?: boolean
          highlight?: string
          id?: string
          is_default?: boolean
          name?: string
          position?: number
          product_id?: string | null
          reply_to?: string | null
          sender_email?: string | null
          sender_name?: string
          signature?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      order_email_sends: {
        Row: {
          click_count: number
          created_at: string
          error: string | null
          first_clicked_at: string | null
          first_opened_at: string | null
          id: string
          is_test: boolean
          last_opened_at: string | null
          open_count: number
          open_token: string
          order_id: string | null
          recipient: string
          sent_at: string | null
          status: string
          template_id: string | null
          tracking_enabled: boolean
        }
        Insert: {
          click_count?: number
          created_at?: string
          error?: string | null
          first_clicked_at?: string | null
          first_opened_at?: string | null
          id?: string
          is_test?: boolean
          last_opened_at?: string | null
          open_count?: number
          open_token?: string
          order_id?: string | null
          recipient: string
          sent_at?: string | null
          status?: string
          template_id?: string | null
          tracking_enabled?: boolean
        }
        Update: {
          click_count?: number
          created_at?: string
          error?: string | null
          first_clicked_at?: string | null
          first_opened_at?: string | null
          id?: string
          is_test?: boolean
          last_opened_at?: string | null
          open_count?: number
          open_token?: string
          order_id?: string | null
          recipient?: string
          sent_at?: string | null
          status?: string
          template_id?: string | null
          tracking_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "order_email_sends_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_tracking_events: {
        Row: {
          city: string | null
          created_at: string
          description: string
          id: string
          occurred_at: string
          order_id: string
          proof_url: string | null
          region: string | null
          status: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          description: string
          id?: string
          occurred_at: string
          order_id: string
          proof_url?: string | null
          region?: string | null
          status: string
        }
        Update: {
          city?: string | null
          created_at?: string
          description?: string
          id?: string
          occurred_at?: string
          order_id?: string
          proof_url?: string | null
          region?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_tracking_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_apis: {
        Row: {
          api_url: string | null
          created_at: string
          enabled: boolean
          environment: string
          id: string
          name: string
          notes: string | null
          provider: string
          provider_config: Json
          public_key: string | null
          secret_key: string | null
          updated_at: string
          webhook_url: string | null
        }
        Insert: {
          api_url?: string | null
          created_at?: string
          enabled?: boolean
          environment?: string
          id?: string
          name: string
          notes?: string | null
          provider?: string
          provider_config?: Json
          public_key?: string | null
          secret_key?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          api_url?: string | null
          created_at?: string
          enabled?: boolean
          environment?: string
          id?: string
          name?: string
          notes?: string | null
          provider?: string
          provider_config?: Json
          public_key?: string | null
          secret_key?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      payment_observations: {
        Row: {
          event_key: string
          id: number
          observed_at: string
          order_id: string
          outcome: string
          provider: string
          source: string
        }
        Insert: {
          event_key: string
          id?: never
          observed_at?: string
          order_id: string
          outcome: string
          provider: string
          source: string
        }
        Update: {
          event_key?: string
          id?: never
          observed_at?: string
          order_id?: string
          outcome?: string
          provider?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_observations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_receipts: {
        Row: {
          created_at: string
          id: string
          mime_type: string
          order_id: string
          size_bytes: number
          status: string
          storage_path: string
        }
        Insert: {
          created_at?: string
          id?: string
          mime_type: string
          order_id: string
          size_bytes: number
          status?: string
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          mime_type?: string
          order_id?: string
          size_bytes?: number
          status?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_orders: {
        Row: {
          amount: number
          campaign_params: Json
          charge_id: string | null
          created_at: string
          customer: Json
          email: string | null
          id: string
          items: Json
          offer_index: number | null
          paid_at: string | null
          parent_transaction_id: string | null
          payment_attempt_key: string | null
          payment_creation_state: string
          payment_verified_at: string | null
          pix_expires_at: string | null
          pix_qrcode: string | null
          provider: string | null
          provider_checked_at: string | null
          provider_webhook_token: string | null
          purchase_role: string | null
          session_id: string | null
          status: string
          tracking_access_hash: string | null
          tracking_carrier: string | null
          tracking_code: string | null
          tracking_email_provider: string | null
          tracking_estimated_at: string | null
          tracking_released_at: string | null
          tracking_url: string | null
          vantra_enabled: boolean
          vantra_items: Json | null
        }
        Insert: {
          amount?: number
          campaign_params?: Json
          charge_id?: string | null
          created_at?: string
          customer?: Json
          email?: string | null
          id?: string
          items?: Json
          offer_index?: number | null
          paid_at?: string | null
          parent_transaction_id?: string | null
          payment_attempt_key?: string | null
          payment_creation_state?: string
          payment_verified_at?: string | null
          pix_expires_at?: string | null
          pix_qrcode?: string | null
          provider?: string | null
          provider_checked_at?: string | null
          provider_webhook_token?: string | null
          purchase_role?: string | null
          session_id?: string | null
          status?: string
          tracking_access_hash?: string | null
          tracking_carrier?: string | null
          tracking_code?: string | null
          tracking_email_provider?: string | null
          tracking_estimated_at?: string | null
          tracking_released_at?: string | null
          tracking_url?: string | null
          vantra_enabled?: boolean
          vantra_items?: Json | null
        }
        Update: {
          amount?: number
          campaign_params?: Json
          charge_id?: string | null
          created_at?: string
          customer?: Json
          email?: string | null
          id?: string
          items?: Json
          offer_index?: number | null
          paid_at?: string | null
          parent_transaction_id?: string | null
          payment_attempt_key?: string | null
          payment_creation_state?: string
          payment_verified_at?: string | null
          pix_expires_at?: string | null
          pix_qrcode?: string | null
          provider?: string | null
          provider_checked_at?: string | null
          provider_webhook_token?: string | null
          purchase_role?: string | null
          session_id?: string | null
          status?: string
          tracking_access_hash?: string | null
          tracking_carrier?: string | null
          tracking_code?: string | null
          tracking_email_provider?: string | null
          tracking_estimated_at?: string | null
          tracking_released_at?: string | null
          tracking_url?: string | null
          vantra_enabled?: boolean
          vantra_items?: Json | null
        }
        Relationships: []
      }
      pix_providers: {
        Row: {
          api_key: string | null
          api_url: string | null
          created_at: string
          enabled: boolean
          id: string
          kind: string
          name: string
          notes: string | null
          updated_at: string
          webhook_url: string | null
        }
        Insert: {
          api_key?: string | null
          api_url?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          kind?: string
          name: string
          notes?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          api_key?: string | null
          api_url?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          kind?: string
          name?: string
          notes?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      presence: {
        Row: {
          created_at: string
          last_seen: string
          path: string | null
          referrer: string | null
          session_id: string
          stage: string
        }
        Insert: {
          created_at?: string
          last_seen?: string
          path?: string | null
          referrer?: string | null
          session_id: string
          stage?: string
        }
        Update: {
          created_at?: string
          last_seen?: string
          path?: string | null
          referrer?: string | null
          session_id?: string
          stage?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string
          delivery_date: string
          description: string | null
          differentials: Json
          discount_percent: number
          free_shipping: boolean
          id: string
          images: Json
          offers: Json
          original_price: number | null
          price: number
          rating: number
          rating_count: number
          reviews: Json
          shipping_fee: number
          short_name: string | null
          sold_count: number
          source_url: string | null
          specs: Json
          store_name: string | null
          title: string
          variations: Json
          warranty: Json
        }
        Insert: {
          category?: string
          created_at?: string
          delivery_date?: string
          description?: string | null
          differentials?: Json
          discount_percent?: number
          free_shipping?: boolean
          id: string
          images?: Json
          offers?: Json
          original_price?: number | null
          price: number
          rating?: number
          rating_count?: number
          reviews?: Json
          shipping_fee?: number
          short_name?: string | null
          sold_count?: number
          source_url?: string | null
          specs?: Json
          store_name?: string | null
          title: string
          variations?: Json
          warranty?: Json
        }
        Update: {
          category?: string
          created_at?: string
          delivery_date?: string
          description?: string | null
          differentials?: Json
          discount_percent?: number
          free_shipping?: boolean
          id?: string
          images?: Json
          offers?: Json
          original_price?: number | null
          price?: number
          rating?: number
          rating_count?: number
          reviews?: Json
          shipping_fee?: number
          short_name?: string | null
          sold_count?: number
          source_url?: string | null
          specs?: Json
          store_name?: string | null
          title?: string
          variations?: Json
          warranty?: Json
        }
        Relationships: []
      }
      stone_pix_audits: {
        Row: {
          checked_at: string
          error_category: string | null
          order_amount_cents: number
          order_id: string
          order_status: string
          outcome: string
          provider: string
          stone_amount_cents: number | null
          stone_status: string | null
        }
        Insert: {
          checked_at?: string
          error_category?: string | null
          order_amount_cents: number
          order_id: string
          order_status: string
          outcome: string
          provider: string
          stone_amount_cents?: number | null
          stone_status?: string | null
        }
        Update: {
          checked_at?: string
          error_category?: string | null
          order_amount_cents?: number
          order_id?: string
          order_status?: string
          outcome?: string
          provider?: string
          stone_amount_cents?: number | null
          stone_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stone_pix_audits_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_config: {
        Row: {
          content: Json
          id: string
          updated_at: string
          updated_by: string | null
          version: number
        }
        Insert: {
          content?: Json
          id: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          content?: Json
          id?: string
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: []
      }
      store_config_versions: {
        Row: {
          content: Json
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          version: number
        }
        Insert: {
          content: Json
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          version: number
        }
        Update: {
          content?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          version?: number
        }
        Relationships: []
      }
      tracker_order_deliveries: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          external_order_id: string
          last_error: string | null
          locked_until: string | null
          next_attempt_at: string
          order_id: string
          state: string
          tracking_code: string | null
        }
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          external_order_id: string
          last_error?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          order_id: string
          state?: string
          tracking_code?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          external_order_id?: string
          last_error?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          order_id?: string
          state?: string
          tracking_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tracker_order_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tracker_order_settings: {
        Row: {
          active_provider: string
          enabled: boolean
          id: string
          replace_legacy: boolean
        }
        Insert: {
          active_provider?: string
          enabled?: boolean
          id?: string
          replace_legacy?: boolean
        }
        Update: {
          active_provider?: string
          enabled?: boolean
          id?: string
          replace_legacy?: boolean
        }
        Relationships: []
      }
      tracking_lookup_limits: {
        Row: {
          attempts: number
          key: string
          updated_at: string
          window_start: string
        }
        Insert: {
          attempts?: number
          key: string
          updated_at?: string
          window_start: string
        }
        Update: {
          attempts?: number
          key?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      tracking_settings: {
        Row: {
          id: string
          tiktok_access_token: string | null
          tiktok_enabled: boolean
          tiktok_event_scope: string
          tiktok_events_api_enabled: boolean
          tiktok_pixel_id: string | null
          tiktok_test_event_code: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          tiktok_access_token?: string | null
          tiktok_enabled?: boolean
          tiktok_event_scope?: string
          tiktok_events_api_enabled?: boolean
          tiktok_pixel_id?: string | null
          tiktok_test_event_code?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          tiktok_access_token?: string | null
          tiktok_enabled?: boolean
          tiktok_event_scope?: string
          tiktok_events_api_enabled?: boolean
          tiktok_pixel_id?: string | null
          tiktok_test_event_code?: string | null
          updated_at?: string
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
          role: Database["public"]["Enums"]["app_role"]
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
      vantra_deliveries: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          id: string
          locked_until: string | null
          next_attempt_at: string
          order_id: string
          payload: Json
          status: string
          transaction_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          id?: string
          locked_until?: string | null
          next_attempt_at?: string
          order_id: string
          payload: Json
          status: string
          transaction_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          id?: string
          locked_until?: string | null
          next_attempt_at?: string
          order_id?: string
          payload?: Json
          status?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vantra_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "pix_orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_analytics_rows: {
        Args: { _since: string; _until: string }
        Returns: Json
      }
      claim_admin: { Args: never; Returns: boolean }
      claim_tracker_orders: {
        Args: { _order_id?: string }
        Returns: {
          attempts: number
          created_at: string
          delivered_at: string | null
          external_order_id: string
          last_error: string | null
          locked_until: string | null
          next_attempt_at: string
          order_id: string
          state: string
          tracking_code: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "tracker_order_deliveries"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_vantra_deliveries: {
        Args: { _order_id?: string }
        Returns: {
          attempts: number
          created_at: string
          delivered_at: string | null
          id: string
          locked_until: string | null
          next_attempt_at: string
          order_id: string
          payload: Json
          status: string
          transaction_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "vantra_deliveries"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      consume_tracking_lookup: {
        Args: { _email_hash: string; _ip_hash: string }
        Returns: boolean
      }
      create_pix_order: {
        Args: {
          _amount: number
          _customer?: Json
          _items: Json
          _provider?: string
          _session_id: string
        }
        Returns: string
      }
      enqueue_order_emails: { Args: { _order_id: string }; Returns: number }
      find_paid_tracking_orders: {
        Args: { _email: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          items: Json
          tracking_access_hash: string
        }[]
      }
      get_stone_pix_audit_batch: {
        Args: { _limit: number }
        Returns: {
          amount: number
          charge_id: string
          id: string
          pix_qrcode: string
          provider: string
          status: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_pix_paid: { Args: { _order_id: string }; Returns: undefined }
      mark_pix_paid_by_charge: { Args: { _charge_id: string }; Returns: string }
      record_order_email_engagement: {
        Args: { _kind: string; _token: string }
        Returns: {
          out_is_test: boolean
          out_order_id: string
        }[]
      }
      select_payment_provider: {
        Args: { _provider: string }
        Returns: undefined
      }
      select_tracking_email_provider: {
        Args: { _provider: string }
        Returns: undefined
      }
      touch_presence: {
        Args: {
          _path: string
          _referrer?: string
          _session_id: string
          _stage: string
        }
        Returns: undefined
      }
      track_event: {
        Args: {
          _name: string
          _path?: string
          _session_id: string
          _value?: number
        }
        Returns: undefined
      }
      track_visit: {
        Args: {
          _device?: string
          _path: string
          _referrer?: string
          _scroll?: number
          _seconds?: number
          _session_id: string
          _stage: string
          _utm?: Json
        }
        Returns: undefined
      }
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
