export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      events: {
        Row: {
          adults: number[];
          created_at: string;
          end_date: string;
          end_time: string | null;
          forms: number[];
          girls: number[];
          id: number;
          name: string;
          profile: string | null;
          season: number;
          start_date: string;
          start_time: string | null;
        };
        Insert: {
          adults?: number[];
          created_at?: string;
          end_date: string;
          end_time?: string | null;
          forms?: number[];
          girls?: number[];
          id?: number;
          name: string;
          profile?: string | null;
          season?: number;
          start_date: string;
          start_time?: string | null;
        };
        Update: {
          adults?: number[];
          created_at?: string;
          end_date?: string;
          end_time?: string | null;
          forms?: number[];
          girls?: number[];
          id?: number;
          name?: string;
          profile?: string | null;
          season?: number;
          start_date?: string;
          start_time?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'events_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      adults: {
        Row: {
          created_at: string;
          email: string | null;
          first_name: string;
          id: number;
          last_name: string;
          member: boolean;
          phone: string | null;
          preferred_name: string | null;
          pronouns: string | null;
          profile: string | null;
          season: number;
          sellers: number[];
          forms: number[];
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          first_name: string;
          id?: number;
          last_name: string;
          member?: boolean;
          phone?: string | null;
          preferred_name?: string | null;
          pronouns?: string | null;
          profile?: string | null;
          season?: number;
          sellers?: number[];
          forms?: number[];
        };
        Update: {
          created_at?: string;
          email?: string | null;
          first_name?: string;
          id?: number;
          last_name?: string;
          member?: boolean;
          phone?: string | null;
          preferred_name?: string | null;
          pronouns?: string | null;
          profile?: string | null;
          season?: number;
          sellers?: number[];
          forms?: number[];
        };
        Relationships: [
          {
            foreignKeyName: 'adults_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'adults_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      badges: {
        Row: {
          created_at: string;
          id: number;
          name: string;
          profile: string | null;
          program_level: string;
          season: number;
          updated_at: string;
          url: string | null;
        };
        Insert: {
          created_at?: string;
          id?: number;
          name: string;
          profile?: string | null;
          program_level: string;
          season: number;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          id?: number;
          name?: string;
          profile?: string | null;
          program_level?: string;
          season?: number;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'badges_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'badges_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_sessions: {
        Row: {
          created_at: string;
          file_name: string;
          file_size: number;
          id: string;
          original_file_data: Json;
          parsed_rows: Json;
          profile: string;
          season: number;
          status: string;
        };
        Insert: {
          created_at?: string;
          file_name: string;
          file_size: number;
          id?: string;
          original_file_data: Json;
          parsed_rows?: Json;
          profile: string;
          season?: number;
          status?: string;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          file_size?: number;
          id?: string;
          original_file_data?: Json;
          parsed_rows?: Json;
          profile?: string;
          season?: number;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_sessions_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'audit_sessions_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      booth_sales: {
        Row: {
          cash_breakdown: Json | null;
          cash_receipts: number | null;
          cookies_sold: Json | null;
          created_at: string;
          credit_receipts: number | null;
          end_time: string | null;
          expected_sales: number | null;
          id: number;
          in_projections: boolean;
          inventory_type: string;
          location: string;
          max_sellers: number | null;
          notes: string | null;
          other_receipts: number | null;
          predicted_cookies: Json | null;
          profile: string;
          sale_date: string;
          scouts_attending: Json | null;
          season: number;
          start_time: string | null;
          status: string | null;
        };
        Insert: {
          cash_breakdown?: Json | null;
          cash_receipts?: number | null;
          cookies_sold?: Json | null;
          created_at?: string;
          credit_receipts?: number | null;
          end_time?: string | null;
          expected_sales?: number | null;
          id?: number;
          in_projections?: boolean;
          inventory_type: string;
          location: string;
          max_sellers?: number | null;
          notes?: string | null;
          other_receipts?: number | null;
          predicted_cookies?: Json | null;
          profile: string;
          sale_date: string;
          scouts_attending?: Json | null;
          season?: number;
          start_time?: string | null;
          status?: string | null;
        };
        Update: {
          cash_breakdown?: Json | null;
          cash_receipts?: number | null;
          cookies_sold?: Json | null;
          created_at?: string;
          credit_receipts?: number | null;
          end_time?: string | null;
          expected_sales?: number | null;
          id?: number;
          in_projections?: boolean;
          inventory_type?: string;
          location?: string;
          max_sellers?: number | null;
          notes?: string | null;
          other_receipts?: number | null;
          predicted_cookies?: Json | null;
          profile?: string;
          sale_date?: string;
          scouts_attending?: Json | null;
          season?: number;
          start_time?: string | null;
          status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'booth_sales_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booth_sales_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      cookie_defaults: {
        Row: {
          created_at: string;
          defaults: Json;
          id: string;
          name: string;
          profile: string;
        };
        Insert: {
          created_at?: string;
          defaults?: Json;
          id?: string;
          name: string;
          profile: string;
        };
        Update: {
          created_at?: string;
          defaults?: Json;
          id?: string;
          name?: string;
          profile?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cookie_defaults_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      cookies: {
        Row: {
          abbreviation: string;
          color: string | null;
          created_at: string;
          id: number;
          is_virtual: boolean | null;
          name: string;
          order: number | null;
          overbooking_allowed: boolean | null;
          percent_of_sale: number | null;
          price: number | null;
          profile: string | null;
          season: number;
        };
        Insert: {
          abbreviation: string;
          color?: string | null;
          created_at?: string;
          id?: number;
          is_virtual?: boolean | null;
          name: string;
          order?: number | null;
          overbooking_allowed?: boolean | null;
          percent_of_sale?: number | null;
          price?: number | null;
          profile?: string | null;
          season?: number;
        };
        Update: {
          abbreviation?: string;
          color?: string | null;
          created_at?: string;
          id?: number;
          is_virtual?: boolean | null;
          name?: string;
          order?: number | null;
          overbooking_allowed?: boolean | null;
          percent_of_sale?: number | null;
          price?: number | null;
          profile?: string | null;
          season?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'cookies_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cookies_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      deposits: {
        Row: {
          amount: number;
          created_at: string;
          deposit_date: string;
          deposited_by: string | null;
          id: number;
          notes: string | null;
          profile: string | null;
          season: number;
        };
        Insert: {
          amount: number;
          created_at?: string;
          deposit_date: string;
          deposited_by?: string | null;
          id?: number;
          notes?: string | null;
          profile?: string | null;
          season?: number;
        };
        Update: {
          amount?: number;
          created_at?: string;
          deposit_date?: string;
          deposited_by?: string | null;
          id?: number;
          notes?: string | null;
          profile?: string | null;
          season?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'deposits_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deposits_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      forms: {
        Row: {
          abbreviation: string;
          created_at: string;
          id: number;
          name: string;
          profile: string | null;
          required: boolean;
          season: number;
          url: string | null;
          who: string;
        };
        Insert: {
          abbreviation: string;
          created_at?: string;
          id?: number;
          name: string;
          profile?: string | null;
          required?: boolean;
          season: number;
          url?: string | null;
          who?: string;
        };
        Update: {
          abbreviation?: string;
          created_at?: string;
          id?: number;
          name?: string;
          profile?: string | null;
          required?: boolean;
          season?: number;
          url?: string | null;
          who?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'forms_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'forms_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      inventory_checks: {
        Row: {
          check_date: string;
          conducted_by: string | null;
          created_at: string;
          discrepancies: Json;
          expected_inventory: Json;
          id: number;
          notes: string | null;
          physical_inventory: Json;
          profile: string;
          season: number;
          status: string;
          total_discrepancies: number;
        };
        Insert: {
          check_date?: string;
          conducted_by?: string | null;
          created_at?: string;
          discrepancies: Json;
          expected_inventory: Json;
          id?: number;
          notes?: string | null;
          physical_inventory: Json;
          profile: string;
          season?: number;
          status?: string;
          total_discrepancies?: number;
        };
        Update: {
          check_date?: string;
          conducted_by?: string | null;
          created_at?: string;
          discrepancies?: Json;
          expected_inventory?: Json;
          id?: number;
          notes?: string | null;
          physical_inventory?: Json;
          profile?: string;
          season?: number;
          status?: string;
          total_discrepancies?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_checks_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_checks_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          cookies: Json | null;
          created_at: string;
          from: number | null;
          id: number;
          notes: string | null;
          order_date: string | null;
          order_num: string | null;
          processed_date: string | null;
          profile: string | null;
          season: number;
          status: string | null;
          supplier: string | null;
          to: number | null;
          type: string | null;
        };
        Insert: {
          cookies?: Json | null;
          created_at?: string;
          from?: number | null;
          id?: number;
          notes?: string | null;
          order_date?: string | null;
          order_num?: string | null;
          processed_date?: string | null;
          profile?: string | null;
          season?: number;
          status?: string | null;
          supplier?: string | null;
          to?: number | null;
          type?: string | null;
        };
        Update: {
          cookies?: Json | null;
          created_at?: string;
          from?: number | null;
          id?: number;
          notes?: string | null;
          order_date?: string | null;
          order_num?: string | null;
          processed_date?: string | null;
          profile?: string | null;
          season?: number;
          status?: string | null;
          supplier?: string | null;
          to?: number | null;
          type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_from_fkey';
            columns: ['from'];
            isOneToOne: false;
            referencedRelation: 'seller_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_from_fkey';
            columns: ['from'];
            isOneToOne: false;
            referencedRelation: 'sellers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_to_fkey';
            columns: ['to'];
            isOneToOne: false;
            referencedRelation: 'seller_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_to_fkey';
            columns: ['to'];
            isOneToOne: false;
            referencedRelation: 'sellers';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          id: number;
          notes: string | null;
          payment_date: string;
          profile: string | null;
          season: number;
          seller_id: number;
          type: string | null;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: number;
          notes?: string | null;
          payment_date: string;
          profile?: string | null;
          season?: number;
          seller_id: number;
          type?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: number;
          notes?: string | null;
          payment_date?: string;
          profile?: string | null;
          season?: number;
          seller_id?: number;
          type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_seller_id_fkey';
            columns: ['seller_id'];
            isOneToOne: false;
            referencedRelation: 'seller_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_seller_id_fkey';
            columns: ['seller_id'];
            isOneToOne: false;
            referencedRelation: 'sellers';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          display_name: string | null;
          id: string;
          is_admin: boolean | null;
          season: number | null;
          state: Json | null;
          updated_at: string | null;
        };
        Insert: {
          display_name?: string | null;
          id: string;
          is_admin?: boolean | null;
          season?: number | null;
          state?: Json | null;
          updated_at?: string | null;
        };
        Update: {
          display_name?: string | null;
          id?: string;
          is_admin?: boolean | null;
          season?: number | null;
          state?: Json | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          created_at: string;
          first_name: string;
          id: string;
          last_name: string;
          season_id: number;
          used_at: string | null;
          used_by: string | null;
        };
        Insert: {
          created_at?: string;
          first_name: string;
          id?: string;
          last_name: string;
          season_id: number;
          used_at?: string | null;
          used_by?: string | null;
        };
        Update: {
          created_at?: string;
          first_name?: string;
          id?: string;
          last_name?: string;
          season_id?: number;
          used_at?: string | null;
          used_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'invitations_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invitations_used_by_fkey';
            columns: ['used_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      season_collaborators: {
        Row: {
          can_edit_booths: boolean;
          can_edit_inventory_checks: boolean;
          can_view_booths: boolean;
          can_view_inventory_checks: boolean;
          created_at: string;
          id: number;
          invited_by: string;
          profile_id: string;
          season_id: number;
        };
        Insert: {
          can_edit_booths?: boolean;
          can_edit_inventory_checks?: boolean;
          can_view_booths?: boolean;
          can_view_inventory_checks?: boolean;
          created_at?: string;
          id?: number;
          invited_by: string;
          profile_id: string;
          season_id: number;
        };
        Update: {
          can_edit_booths?: boolean;
          can_edit_inventory_checks?: boolean;
          can_view_booths?: boolean;
          can_view_inventory_checks?: boolean;
          created_at?: string;
          id?: number;
          invited_by?: string;
          profile_id?: string;
          season_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'season_collaborators_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'season_collaborators_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'season_collaborators_season_id_fkey';
            columns: ['season_id'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      seasons: {
        Row: {
          created_at: string;
          id: number;
          profile: string;
          publish_booth_sale_sign_ups: boolean;
          publish_girl_request_form: boolean | null;
          troop_number: string;
          year: number;
        };
        Insert: {
          created_at?: string;
          id?: number;
          profile: string;
          publish_booth_sale_sign_ups?: boolean;
          publish_girl_request_form?: boolean | null;
          troop_number?: string;
          year: number;
        };
        Update: {
          created_at?: string;
          id?: number;
          profile?: string;
          publish_booth_sale_sign_ups?: boolean;
          publish_girl_request_form?: boolean | null;
          troop_number?: string;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'seasons_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      sellers: {
        Row: {
          badges_earned: number[];
          badges_received: number[];
          created_at: string;
          email: string | null;
          first_name: string;
          forms: number[];
          id: number;
          last_name: string;
          preferred_name: string | null;
          program_level: string | null;
          pronouns: string | null;
          profile: string | null;
          season: number;
        };
        Insert: {
          badges_earned?: number[];
          badges_received?: number[];
          created_at?: string;
          email?: string | null;
          first_name: string;
          forms?: number[];
          id?: number;
          last_name: string;
          preferred_name?: string | null;
          program_level?: string | null;
          pronouns?: string | null;
          profile?: string | null;
          season?: number;
        };
        Update: {
          badges_earned?: number[];
          badges_received?: number[];
          created_at?: string;
          email?: string | null;
          first_name?: string;
          forms?: number[];
          id?: number;
          last_name?: string;
          preferred_name?: string | null;
          program_level?: string | null;
          pronouns?: string | null;
          profile?: string | null;
          season?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'sellers_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sellers_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
      uploads: {
        Row: {
          created_at: string;
          data: Json | null;
          id: number;
          profile: string | null;
          season: number;
        };
        Insert: {
          created_at?: string;
          data?: Json | null;
          id?: number;
          profile?: string | null;
          season?: number;
        };
        Update: {
          created_at?: string;
          data?: Json | null;
          id?: number;
          profile?: string | null;
          season?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'uploads_profile_fkey';
            columns: ['profile'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'uploads_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      seller_requests: {
        Row: {
          first_name: string | null;
          id: number | null;
          season: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'sellers_season_fkey';
            columns: ['season'];
            isOneToOne: false;
            referencedRelation: 'seasons';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      booth_signup_has_no_recorded_sales: {
        Args: { p_cookies_sold: Json };
        Returns: boolean;
      };
      get_collaborator_invitation: {
        Args: { invitation_id: string };
        Returns: {
          season_id: number;
          troop_number: string;
          year: number;
          first_name: string;
          last_name: string;
        }[];
      };
      get_public_booth_signup: {
        Args: { p_season: number };
        Returns: Json;
      };
      is_admin: { Args: { p_profile_id: string }; Returns: boolean };
      is_season_collaborator: {
        Args: { p_profile_id: string; p_season_id: number };
        Returns: boolean;
      };
      is_season_owner: {
        Args: { p_profile_id: string; p_season_id: number };
        Returns: boolean;
      };
      redeem_collaborator_invitation: {
        Args: { invitation_id: string };
        Returns: number;
      };
      save_public_booth_signups: {
        Args: { p_season: number; p_seller: number; p_booth_ids: number[] };
        Returns: undefined;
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
