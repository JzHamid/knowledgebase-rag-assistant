import { z } from "zod";

const supabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal("")),
});

export type SupabaseEnv =
  | {
      isConfigured: true;
      url: string;
      anonKey: string;
    }
  | {
      isConfigured: false;
      url: null;
      anonKey: null;
    };

export function getSupabaseEnv(): SupabaseEnv {
  const parsed = supabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    return {
      isConfigured: false,
      url: null,
      anonKey: null,
    };
  }

  const url = parsed.data.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return {
      isConfigured: false,
      url: null,
      anonKey: null,
    };
  }

  return {
    isConfigured: true,
    url,
    anonKey,
  };
}
