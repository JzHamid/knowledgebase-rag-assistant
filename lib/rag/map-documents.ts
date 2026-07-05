import { chunkDocumentContent } from "./chunk-text";
import { tokenize } from "./keyword-retrieval";
import { sampleDocuments, type KnowledgeDocument } from "./sample-documents";
import type {
  SupabaseChunkRow,
  SupabaseDocumentRow,
} from "@/lib/supabase/server";

export function getLocalDocumentsWithChunks(): KnowledgeDocument[] {
  return sampleDocuments.map((document) => ({
    ...document,
    sourceType: "local_sample",
    chunks: chunkDocumentContent(document.content).map((chunk) => ({
      documentId: document.id,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      tokenEstimate: chunk.tokenEstimate,
    })),
  }));
}

export function mapSupabaseDocuments(
  documents: SupabaseDocumentRow[],
  chunks: SupabaseChunkRow[],
): KnowledgeDocument[] {
  const chunksByDocumentId = new Map<string, SupabaseChunkRow[]>();

  for (const chunk of chunks) {
    const documentChunks = chunksByDocumentId.get(chunk.document_id) ?? [];
    documentChunks.push(chunk);
    chunksByDocumentId.set(chunk.document_id, documentChunks);
  }

  return documents.map((document) => {
    const documentChunks = (chunksByDocumentId.get(document.id) ?? []).sort(
      (first, second) => first.chunk_index - second.chunk_index,
    );

    return {
      id: document.id,
      title: document.title,
      category: "Supabase",
      owner: "Workspace",
      updatedAt: formatDate(document.updated_at),
      summary: document.description || createSummary(document.content),
      description: document.description,
      keywords: createKeywords(document),
      content: document.content,
      sourceType: document.source_type,
      createdAt: document.created_at,
      chunks: documentChunks.map((chunk) => ({
        id: chunk.id,
        documentId: chunk.document_id,
        chunkIndex: chunk.chunk_index,
        content: chunk.content,
        tokenEstimate: chunk.token_estimate,
        hasEmbedding: Boolean(chunk.embedding),
        createdAt: chunk.created_at,
      })),
    };
  });
}

function createKeywords(document: SupabaseDocumentRow): string[] {
  return tokenize(`${document.title} ${document.description ?? ""}`).slice(0, 6);
}

function createSummary(content: string): string {
  if (content.length <= 150) {
    return content;
  }

  return `${content.slice(0, 147).trim()}...`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}
