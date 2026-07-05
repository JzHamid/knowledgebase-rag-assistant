import { NextResponse, type NextRequest } from "next/server";
import {
  evaluateSourceCoverage,
  generateGroundedAnswer,
  runKeywordRetrieval,
  type RetrievedSource,
} from "@/lib/rag";
import {
  getLocalDocumentsWithChunks,
  mapSupabaseDocuments,
} from "@/lib/rag/map-documents";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  SupabaseChunkRow,
  SupabaseDocumentRow,
} from "@/lib/supabase/server";
import { questionInputSchema } from "@/lib/validations";
import {
  getEmbeddingStatus,
  runVectorSearch,
  SEMANTIC_MATCH_THRESHOLD,
} from "@/lib/vector-search";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = questionInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Question input is invalid.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const question = parsed.data.question;
  const supabase = createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      runKeywordRetrieval(question, getLocalDocumentsWithChunks()),
    );
  }

  const documents = await loadSupabaseDocuments();
  let embeddingStatus = null;

  try {
    embeddingStatus = await getEmbeddingStatus(supabase);
  } catch (error) {
    console.error("Embedding status read failed; using keyword fallback", error);
  }

  if (embeddingStatus?.isSemanticReady) {
    try {
      const semanticSources = await runVectorSearch({
        question,
        supabase,
        matchCount: 5,
        matchThreshold: SEMANTIC_MATCH_THRESHOLD,
      });
      const coverage = evaluateSourceCoverage(question, semanticSources);

      if (semanticSources.length > 0 && coverage.hasReliableCoverage) {
        const groundedAnswer = await generateGroundedAnswer({
          question,
          sources: semanticSources,
        });

        return NextResponse.json({
          question,
          sources: semanticSources,
          answer: groundedAnswer.answer,
          queryTerms: coverage.queryTerms,
          retrievalMethod: "semantic",
          answerGenerationMethod: groundedAnswer.method,
          coverageScore: coverage.coverageScore,
          embeddingStatus,
        });
      }
    } catch (error) {
      console.error("Semantic retrieval failed; using keyword fallback", error);
    }
  }

  const fallbackResult = runKeywordRetrieval(question, documents);

  if (fallbackResult.sources.length === 0) {
    return NextResponse.json({
      ...fallbackResult,
      retrievalMethod: "keyword",
      embeddingStatus,
    });
  }

  const groundedFallbackAnswer = await generateGroundedAnswer({
    question,
    sources: fallbackResult.sources,
  });

  return NextResponse.json({
    ...fallbackResult,
    answer: groundedFallbackAnswer.answer,
    sources: fallbackResult.sources.map(markAsKeywordFallback),
    retrievalMethod: "keyword",
    answerGenerationMethod: groundedFallbackAnswer.method,
    embeddingStatus,
  });
}

async function loadSupabaseDocuments() {
  const supabase = createServerSupabaseClient();

  if (!supabase) {
    return getLocalDocumentsWithChunks();
  }

  const { data: documentRows, error: documentsError } = await supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false });

  if (documentsError) {
    console.error("Supabase documents read failed during chat", documentsError);
    return getLocalDocumentsWithChunks();
  }

  const documents = (documentRows ?? []) as SupabaseDocumentRow[];
  const documentIds = documents.map((document) => document.id);

  if (documentIds.length === 0) {
    return [];
  }

  const { data: chunkRows, error: chunksError } = await supabase
    .from("document_chunks")
    .select("*")
    .in("document_id", documentIds)
    .order("chunk_index", { ascending: true });

  if (chunksError) {
    console.error("Supabase chunks read failed during chat", chunksError);
    return mapSupabaseDocuments(documents, []);
  }

  return mapSupabaseDocuments(documents, (chunkRows ?? []) as SupabaseChunkRow[]);
}

function markAsKeywordFallback(source: RetrievedSource): RetrievedSource {
  return {
    ...source,
    retrievalMethod: "keyword",
  };
}
