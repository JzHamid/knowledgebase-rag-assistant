import { NextResponse, type NextRequest } from "next/server";
import { documentInputSchema } from "@/lib/validations";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  SupabaseChunkRow,
  SupabaseDocumentRow,
} from "@/lib/supabase/server";
import { chunkDocumentContent } from "@/lib/rag";
import {
  getLocalDocumentsWithChunks,
  mapSupabaseDocuments,
} from "@/lib/rag/map-documents";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json({
      dataSource: "local",
      isSupabaseConfigured: false,
      documents: getLocalDocumentsWithChunks(),
    });
  }

  const { data: documentRows, error: documentsError } = await supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false });

  if (documentsError) {
    console.error("Supabase documents read failed", documentsError);
    return NextResponse.json(
      {
        message:
          "Unable to load Supabase documents. Check that supabase/schema.sql has been run.",
      },
      { status: 500 },
    );
  }

  const documents = (documentRows ?? []) as SupabaseDocumentRow[];
  const documentIds = documents.map((document) => document.id);
  let chunks: SupabaseChunkRow[] = [];

  if (documentIds.length > 0) {
    const { data: chunkRows, error: chunksError } = await supabase
      .from("document_chunks")
      .select("*")
      .in("document_id", documentIds)
      .order("chunk_index", { ascending: true });

    if (chunksError) {
      console.error("Supabase chunks read failed", chunksError);
      return NextResponse.json(
        {
          message:
            "Unable to load document chunks. Check that supabase/schema.sql has been run.",
        },
        { status: 500 },
      );
    }

    chunks = (chunkRows ?? []) as SupabaseChunkRow[];
  }

  return NextResponse.json({
    dataSource: "supabase",
    isSupabaseConfigured: true,
    documents: mapSupabaseDocuments(documents, chunks),
  });
}

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      {
        message:
          "Supabase is not configured. Add Supabase environment variables to persist new documents.",
      },
      { status: 503 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = documentInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Document input is invalid.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const chunks = chunkDocumentContent(input.content);

  const { data: documentRow, error: documentError } = await supabase
    .from("documents")
    .insert({
      title: input.title,
      description: input.description || null,
      content: input.content,
      source_type: "manual",
    })
    .select("*")
    .single();

  if (documentError || !documentRow) {
    console.error("Supabase document insert failed", documentError);
    return NextResponse.json(
      {
        message:
          "Unable to save document. Check Supabase permissions and schema setup.",
      },
      { status: 500 },
    );
  }

  const document = documentRow as SupabaseDocumentRow;
  const chunkRowsToInsert = chunks.map((chunk) => ({
    document_id: document.id,
    chunk_index: chunk.chunkIndex,
    content: chunk.content,
    token_estimate: chunk.tokenEstimate,
  }));

  const { data: chunkRows, error: chunksError } = await supabase
    .from("document_chunks")
    .insert(chunkRowsToInsert)
    .select("*");

  if (chunksError) {
    console.error("Supabase chunk insert failed", chunksError);
    return NextResponse.json(
      {
        message:
          "Document saved, but chunk creation failed. Check Supabase chunk permissions.",
      },
      { status: 500 },
    );
  }

  const mappedDocument = mapSupabaseDocuments(
    [document],
    (chunkRows ?? []) as SupabaseChunkRow[],
  )[0];

  return NextResponse.json(
    {
      dataSource: "supabase",
      document: mappedDocument,
    },
    { status: 201 },
  );
}
