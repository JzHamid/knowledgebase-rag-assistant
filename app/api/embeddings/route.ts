import { NextResponse } from "next/server";
import { generateEmbedding, getEmbeddingConfig } from "@/lib/embeddings";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getEmbeddingStatus } from "@/lib/vector-search";

export const dynamic = "force-dynamic";

type ChunkForEmbedding = {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
};

type DocumentTitleRow = {
  id: string;
  title: string;
};

export async function GET() {
  const supabase = createServerSupabaseClient();

  try {
    const status = await getEmbeddingStatus(supabase);
    return NextResponse.json(status);
  } catch {
    return NextResponse.json(
      {
        message:
          "Unable to read embedding status. Check that the Phase 3 schema has been run.",
      },
      { status: 500 },
    );
  }
}

export async function POST() {
  const supabase = createServerSupabaseClient();
  const embeddingConfig = getEmbeddingConfig();

  if (!supabase) {
    return NextResponse.json(
      {
        message:
          "Supabase is not configured. Keyword retrieval is still available in local sample mode.",
      },
      { status: 503 },
    );
  }

  if (!embeddingConfig.isConfigured) {
    return NextResponse.json(
      {
        message:
          "Semantic search is not configured. Add GEMINI_API_KEY or OPENAI_API_KEY; keyword retrieval is still available.",
      },
      { status: 503 },
    );
  }

  const { data: chunkRows, error: chunksError } = await supabase
    .from("document_chunks")
    .select("id, document_id, chunk_index, content")
    .is("embedding", null)
    .order("created_at", { ascending: true });

  if (chunksError) {
    console.error("Unable to load chunks for embedding", chunksError);
    return NextResponse.json(
      {
        message:
          "Unable to load chunks for embedding. Check that the Phase 3 schema has been run.",
      },
      { status: 500 },
    );
  }

  const chunks = (chunkRows ?? []) as ChunkForEmbedding[];

  if (chunks.length === 0) {
    const status = await getEmbeddingStatus(supabase);
    return NextResponse.json({
      message: "All chunks already have embeddings.",
      embeddedCount: 0,
      status,
    });
  }

  const documentIds = Array.from(
    new Set(chunks.map((chunk) => chunk.document_id)),
  );
  const { data: documentRows, error: documentsError } = await supabase
    .from("documents")
    .select("id, title")
    .in("id", documentIds);

  if (documentsError) {
    console.error("Unable to load document titles for embedding", documentsError);
    return NextResponse.json(
      {
        message: "Unable to load document metadata for embedding.",
      },
      { status: 500 },
    );
  }

  const titlesById = new Map(
    ((documentRows ?? []) as DocumentTitleRow[]).map((document) => [
      document.id,
      document.title,
    ]),
  );

  let embeddedCount = 0;

  for (const chunk of chunks) {
    let embedding: number[];

    try {
      embedding = await generateEmbedding({
        text: chunk.content,
        inputType: "document",
        title: titlesById.get(chunk.document_id),
      });
    } catch (error) {
      console.error("Embedding provider request failed", error);
      return NextResponse.json(
        {
          message:
            "Embedding provider request failed. Check your API key and provider access.",
          embeddedCount,
        },
        { status: 502 },
      );
    }

    const { error: updateError } = await supabase
      .from("document_chunks")
      .update({ embedding })
      .eq("id", chunk.id);

    if (updateError) {
      console.error("Unable to save chunk embedding", updateError);
      return NextResponse.json(
        {
          message:
            "Embedding generation started, but saving a chunk embedding failed.",
          embeddedCount,
        },
        { status: 500 },
      );
    }

    embeddedCount += 1;
  }

  const status = await getEmbeddingStatus(supabase);

  return NextResponse.json({
    message: `Embedded ${embeddedCount} chunks.`,
    embeddedCount,
    status,
  });
}
