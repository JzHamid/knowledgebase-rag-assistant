import { getEmbeddingEnv } from "@/lib/env";

export const EMBEDDING_DIMENSION = 1536;
export const GEMINI_EMBEDDING_MODEL = "gemini-embedding-2";
export const OPENAI_EMBEDDING_MODEL = "text-embedding-3-small";

export type EmbeddingProvider = "gemini" | "openai";
export type EmbeddingInputType = "document" | "query";

export type EmbeddingConfig = {
  isConfigured: boolean;
  provider: EmbeddingProvider | null;
  model: string | null;
  dimension: number;
};

type GenerateEmbeddingInput = {
  text: string;
  inputType: EmbeddingInputType;
  title?: string;
};

type GeminiEmbeddingResponse = {
  embedding?: {
    values?: number[];
  };
  embeddings?: Array<{
    values?: number[];
  }>;
};

type OpenAIEmbeddingResponse = {
  data?: Array<{
    embedding?: number[];
  }>;
  error?: {
    message?: string;
  };
};

export function getEmbeddingConfig(): EmbeddingConfig {
  const env = getEmbeddingEnv();

  if (!env.isConfigured) {
    return {
      isConfigured: false,
      provider: null,
      model: null,
      dimension: EMBEDDING_DIMENSION,
    };
  }

  return {
    isConfigured: true,
    provider: env.provider,
    model:
      env.provider === "gemini" ? GEMINI_EMBEDDING_MODEL : OPENAI_EMBEDDING_MODEL,
    dimension: EMBEDDING_DIMENSION,
  };
}

export async function generateEmbedding({
  text,
  inputType,
  title,
}: GenerateEmbeddingInput): Promise<number[]> {
  const env = getEmbeddingEnv();

  if (!env.isConfigured) {
    throw new Error("Embedding provider is not configured.");
  }

  const formattedText =
    env.provider === "gemini"
      ? formatGeminiText(text, inputType, title)
      : formatOpenAIText(text, inputType, title);

  const embedding =
    env.provider === "gemini"
      ? await generateGeminiEmbedding(formattedText, env.apiKey)
      : await generateOpenAIEmbedding(formattedText, env.apiKey);

  if (embedding.length !== EMBEDDING_DIMENSION) {
    throw new Error(
      `Embedding provider returned ${embedding.length} dimensions instead of ${EMBEDDING_DIMENSION}.`,
    );
  }

  return embedding;
}

function formatGeminiText(
  text: string,
  inputType: EmbeddingInputType,
  title?: string,
): string {
  if (inputType === "query") {
    return `task: question answering | query: ${text}`;
  }

  return `title: ${title || "none"} | text: ${text}`;
}

function formatOpenAIText(
  text: string,
  inputType: EmbeddingInputType,
  title?: string,
): string {
  if (inputType === "query") {
    return `Question: ${text}`;
  }

  return `Title: ${title || "Untitled"}\nText: ${text}`;
}

async function generateGeminiEmbedding(
  text: string,
  apiKey: string,
): Promise<number[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_EMBEDDING_MODEL}:embedContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        model: `models/${GEMINI_EMBEDDING_MODEL}`,
        content: {
          parts: [{ text }],
        },
        output_dimensionality: EMBEDDING_DIMENSION,
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Gemini embedding request failed.");
  }

  const data = (await response.json()) as GeminiEmbeddingResponse;
  const values = data.embedding?.values ?? data.embeddings?.[0]?.values;

  if (!values) {
    throw new Error("Gemini embedding response did not include values.");
  }

  return values;
}

async function generateOpenAIEmbedding(
  text: string,
  apiKey: string,
): Promise<number[]> {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: OPENAI_EMBEDDING_MODEL,
      input: text,
      dimensions: EMBEDDING_DIMENSION,
      encoding_format: "float",
    }),
  });

  if (!response.ok) {
    throw new Error("OpenAI embedding request failed.");
  }

  const data = (await response.json()) as OpenAIEmbeddingResponse;
  const values = data.data?.[0]?.embedding;

  if (!values) {
    throw new Error(
      data.error?.message || "OpenAI embedding response did not include values.",
    );
  }

  return values;
}
