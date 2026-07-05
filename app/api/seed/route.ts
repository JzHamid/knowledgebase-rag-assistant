import { NextResponse } from "next/server";
import { sampleDocuments, chunkDocumentContent } from "@/lib/rag";
import { mapSupabaseDocuments } from "@/lib/rag/map-documents";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  SupabaseChunkRow,
  SupabaseDocumentRow,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const supabase = createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      {
        message:
          "Supabase is not configured. Add Supabase environment variables before seeding demo documents.",
      },
      { status: 503 },
    );
  }

  const sampleTitles = sampleDocuments.map((document) => document.title);
  const { data: existingRows, error: existingError } = await supabase
    .from("documents")
    .select("title")
    .in("title", sampleTitles);

  if (existingError) {
    console.error("Supabase seed duplicate check failed", existingError);
    return NextResponse.json(
      {
        message:
          "Unable to check existing documents. Confirm that supabase/schema.sql has been run.",
      },
      { status: 500 },
    );
  }

  const existingTitles = new Set(
    (existingRows ?? []).map((row) => String(row.title)),
  );
  const documentsToSeed = sampleDocuments.filter(
    (document) => !existingTitles.has(document.title),
  );

  if (documentsToSeed.length === 0) {
    return NextResponse.json({
      dataSource: "supabase",
      insertedCount: 0,
      skippedCount: sampleDocuments.length,
      documents: [],
    });
  }

  const { data: insertedRows, error: insertError } = await supabase
    .from("documents")
    .insert(
      documentsToSeed.map((document) => ({
        title: document.title,
        description: document.summary,
        content: document.content,
        source_type: "demo_seed",
      })),
    )
    .select("*");

  if (insertError || !insertedRows) {
    console.error("Supabase seed document insert failed", insertError);
    return NextResponse.json(
      {
        message:
          "Unable to seed demo documents. Check Supabase permissions and schema setup.",
      },
      { status: 500 },
    );
  }

  const insertedDocuments = insertedRows as SupabaseDocumentRow[];
  const insertedByTitle = new Map(
    insertedDocuments.map((document) => [document.title, document]),
  );

  const chunkRowsToInsert = documentsToSeed.flatMap((sampleDocument) => {
    const insertedDocument = insertedByTitle.get(sampleDocument.title);

    if (!insertedDocument) {
      return [];
    }

    return chunkDocumentContent(sampleDocument.content).map((chunk) => ({
      document_id: insertedDocument.id,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
      token_estimate: chunk.tokenEstimate,
    }));
  });

  const { data: insertedChunkRows, error: chunksError } = await supabase
    .from("document_chunks")
    .insert(chunkRowsToInsert)
    .select("*");

  if (chunksError) {
    console.error("Supabase seed chunk insert failed", chunksError);
    return NextResponse.json(
      {
        message:
          "Demo documents were seeded, but chunk creation failed. Check Supabase chunk permissions.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    dataSource: "supabase",
    insertedCount: insertedDocuments.length,
    skippedCount: sampleDocuments.length - insertedDocuments.length,
    documents: mapSupabaseDocuments(
      insertedDocuments,
      (insertedChunkRows ?? []) as SupabaseChunkRow[],
    ),
  });
}
