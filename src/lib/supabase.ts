// FraudGraph Intelligence — Supabase client (optional / live mode)
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const hasLiveConfig = Boolean(url && anon);

export const supabase: SupabaseClient | null = hasLiveConfig
  ? createClient(url as string, anon as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

export const dataMode: "live" | "demo" = hasLiveConfig ? "live" : "demo";
