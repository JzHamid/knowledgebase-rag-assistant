import { z } from "zod";

const supabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal("")),
  GEMINI_API_KEY: z.string().min(1).optional().or(z.literal("")),
  OPENAI_API_KEY: z.string().min(1).optional().or(z.literal("")),
  ENABLE_GEMINI_ANSWERS: z.enum(["true", "false"]).optional().or(z.literal("")),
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
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ENABLE_GEMINI_ANSWERS: process.env.ENABLE_GEMINI_ANSWERS,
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

export type EmbeddingEnv =
  | {
      isConfigured: true;
      provider: "gemini" | "openai";
      apiKey: string;
    }
  | {
      isConfigured: false;
      provider: null;
      apiKey: null;
    };

export function getEmbeddingEnv(): EmbeddingEnv {
  const parsed = supabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ENABLE_GEMINI_ANSWERS: process.env.ENABLE_GEMINI_ANSWERS,
  });

  if (!parsed.success) {
    return {
      isConfigured: false,
      provider: null,
      apiKey: null,
    };
  }

  if (parsed.data.GEMINI_API_KEY) {
    return {
      isConfigured: true,
      provider: "gemini",
      apiKey: parsed.data.GEMINI_API_KEY,
    };
  }

  if (parsed.data.OPENAI_API_KEY) {
    return {
      isConfigured: true,
      provider: "openai",
      apiKey: parsed.data.OPENAI_API_KEY,
    };
  }

  return {
    isConfigured: false,
    provider: null,
    apiKey: null,
  };
}

export type GeminiAnswerEnv =
  | {
      isConfigured: true;
      apiKey: string;
    }
  | {
      isConfigured: false;
      apiKey: null;
    };

export function getGeminiAnswerEnv(): GeminiAnswerEnv {
  const parsed = supabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ENABLE_GEMINI_ANSWERS: process.env.ENABLE_GEMINI_ANSWERS,
  });

  if (
    !parsed.success ||
    parsed.data.ENABLE_GEMINI_ANSWERS !== "true" ||
    !parsed.data.GEMINI_API_KEY
  ) {
    return {
      isConfigured: false,
      apiKey: null,
    };
  }

  return {
    isConfigured: true,
    apiKey: parsed.data.GEMINI_API_KEY,
  };
}
