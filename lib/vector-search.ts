import type { SupabaseClient } from "@supabase/supabase-js";
import { generateEmbedding, getEmbeddingConfig } from "@/lib/embeddings";
import type { KnowledgeDocument, RetrievedSource } from "@/lib/rag";

export type EmbeddingStatus = {
  isSupabaseConfigured: boolean;
  isEmbeddingConfigured: boolean;
  provider: "gemini" | "openai" | null;
  model: string | null;
  dimension: number;
  totalChunks: number;
  embeddedChunks: number;
  isSemanticReady: boolean;
};

export const SEMANTIC_MATCH_THRESHOLD = 0.45;

type MatchDocumentChunkRow = {
  chunk_id: string;
  document_id: string;
  document_title: string;
  document_description: string | null;
  chunk_index: number;
  content: string;
  similarity: number;
};

export async function getEmbeddingStatus(
  supabase: SupabaseClient | null,
): Promise<EmbeddingStatus> {
  const config = getEmbeddingConfig();

  if (!supabase) {
    return {
      isSupabaseConfigured: false,
      isEmbeddingConfigured: config.isConfigured,
      provider: config.provider,
      model: config.model,
      dimension: config.dimension,
      totalChunks: 0,
      embeddedChunks: 0,
      isSemanticReady: false,
    };
  }

  const [totalResult, embeddedResult] = await Promise.all([
    supabase
      .from("document_chunks")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("document_chunks")
      .select("id", { count: "exact", head: true })
      .not("embedding", "is", null),
  ]);

  if (totalResult.error || embeddedResult.error) {
    throw new Error("Unable to read embedding status.");
  }

  return {
    isSupabaseConfigured: true,
    isEmbeddingConfigured: config.isConfigured,
    provider: config.provider,
    model: config.model,
    dimension: config.dimension,
    totalChunks: totalResult.count ?? 0,
    embeddedChunks: embeddedResult.count ?? 0,
    isSemanticReady:
      config.isConfigured &&
      (totalResult.count ?? 0) > 0 &&
      (embeddedResult.count ?? 0) > 0,
  };
}

export async function runVectorSearch({
  question,
  supabase,
  matchCount = 5,
  matchThreshold = SEMANTIC_MATCH_THRESHOLD,
}: {
  question: string;
  supabase: SupabaseClient;
  matchCount?: number;
  matchThreshold?: number;
}): Promise<RetrievedSource[]> {
  const queryEmbedding = await generateEmbedding({
    text: question,
    inputType: "query",
  });

  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: queryEmbedding,
    match_threshold: matchThreshold,
    match_count: matchCount,
  });

  if (error) {
    throw new Error("Vector search failed.");
  }

  return ((data ?? []) as MatchDocumentChunkRow[])
    .filter((match) => match.similarity >= matchThreshold)
    .map((match) => ({
      document: createMatchedDocument(match),
      score: Math.round(match.similarity * 100),
      matchedTerms: [],
      excerpt: match.content,
      relevance: getSemanticRelevance(match.similarity),
      retrievalMethod: "semantic",
      similarity: match.similarity,
      chunkIndex: match.chunk_index,
    }));
}

function createMatchedDocument(match: MatchDocumentChunkRow): KnowledgeDocument {
  return {
    id: match.document_id,
    title: match.document_title,
    category: "Supabase",
    owner: "Workspace",
    updatedAt: "Semantic match",
    summary: match.document_description || match.content,
    description: match.document_description,
    keywords: [],
    content: match.content,
    sourceType: "supabase",
    chunks: [
      {
        id: match.chunk_id,
        documentId: match.document_id,
        chunkIndex: match.chunk_index,
        content: match.content,
        hasEmbedding: true,
      },
    ],
  };
}

function getSemanticRelevance(similarity: number): RetrievedSource["relevance"] {
  if (similarity >= 0.75) {
    return "High";
  }

  if (similarity >= 0.5) {
    return "Medium";
  }

  return "Low";
}
