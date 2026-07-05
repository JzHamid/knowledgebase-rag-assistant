import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";

export type SupabaseDocumentRow = {
  id: string;
  title: string;
  description: string | null;
  source_type: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type SupabaseChunkRow = {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  token_estimate: number | null;
  embedding?: number[] | string | null;
  created_at: string;
};

export function createServerSupabaseClient() {
  const env = getSupabaseEnv();

  if (!env.isConfigured) {
    return null;
  }

  return createClient(env.url, env.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
