"use client";

import { useCallback, useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { DocumentLibraryPanel } from "@/components/document-library-panel";
import { sampleDocuments, type KnowledgeDocument } from "@/lib/rag";
import type { DocumentInput } from "@/lib/validations";

type DataSource = "local" | "supabase";

type EmbeddingStatus = {
  isSupabaseConfigured: boolean;
  isEmbeddingConfigured: boolean;
  provider: "gemini" | "openai" | null;
  model: string | null;
  dimension: number;
  totalChunks: number;
  embeddedChunks: number;
  isSemanticReady: boolean;
};

type DocumentsResponse = {
  dataSource: DataSource;
  isSupabaseConfigured: boolean;
  documents: KnowledgeDocument[];
  message?: string;
};

type ActionResult = {
  success: boolean;
  message: string;
};

export function RagAssistant() {
  const [documents, setDocuments] =
    useState<KnowledgeDocument[]>(sampleDocuments);
  const [dataSource, setDataSource] = useState<DataSource>("local");
  const [isSupabaseConfigured, setIsSupabaseConfigured] = useState(false);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [libraryError, setLibraryError] = useState("");
  const [isSeeding, setIsSeeding] = useState(false);
  const [isEmbedding, setIsEmbedding] = useState(false);
  const [embeddingStatus, setEmbeddingStatus] =
    useState<EmbeddingStatus | null>(null);

  const loadEmbeddingStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/embeddings", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load embedding status.");
      }

      const payload = (await response.json()) as EmbeddingStatus;
      setEmbeddingStatus(payload);
    } catch {
      setEmbeddingStatus(null);
    }
  }, []);

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocuments(true);
    setLibraryError("");

    try {
      const response = await fetch("/api/documents", {
        cache: "no-store",
      });
      const payload = (await response.json()) as DocumentsResponse;

      if (!response.ok) {
        throw new Error(payload.message || "Unable to load documents.");
      }

      setDocuments(payload.documents);
      setDataSource(payload.dataSource);
      setIsSupabaseConfigured(payload.isSupabaseConfigured);
      await loadEmbeddingStatus();
    } catch (error) {
      setDataSource("local");
      setDocuments(sampleDocuments);
      setLibraryError(
        error instanceof Error
          ? error.message
          : "Unable to load documents. Showing local samples.",
      );
    } finally {
      setIsLoadingDocuments(false);
    }
  }, [loadEmbeddingStatus]);

  useEffect(() => {
    void Promise.resolve().then(() => loadDocuments());
  }, [loadDocuments]);

  async function addDocument(input: DocumentInput): Promise<ActionResult> {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        message:
          "Configure Supabase environment variables before adding persistent documents.",
      };
    }

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        return {
          success: false,
          message: payload.message || "Unable to add document.",
        };
      }

      await loadDocuments();
      await loadEmbeddingStatus();

      return {
        success: true,
        message: "Document saved and chunked in Supabase.",
      };
    } catch {
      return {
        success: false,
        message: "Unable to add document. Check your Supabase connection.",
      };
    }
  }

  async function seedDocuments(): Promise<ActionResult> {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        message:
          "Configure Supabase environment variables before seeding demo documents.",
      };
    }

    setIsSeeding(true);

    try {
      const response = await fetch("/api/seed", {
        method: "POST",
      });
      const payload = (await response.json()) as {
        insertedCount?: number;
        message?: string;
      };

      if (!response.ok) {
        return {
          success: false,
          message: payload.message || "Unable to seed demo documents.",
        };
      }

      await loadDocuments();
      await loadEmbeddingStatus();

      return {
        success: true,
        message:
          payload.insertedCount && payload.insertedCount > 0
            ? `Seeded ${payload.insertedCount} demo documents.`
            : "Demo documents were already seeded.",
      };
    } catch {
      return {
        success: false,
        message: "Unable to seed demo documents. Check your Supabase setup.",
      };
    } finally {
      setIsSeeding(false);
    }
  }

  async function embedDocuments(): Promise<ActionResult> {
    setIsEmbedding(true);

    try {
      const response = await fetch("/api/embeddings", {
        method: "POST",
      });
      const payload = (await response.json()) as {
        message?: string;
        status?: EmbeddingStatus;
      };

      if (payload.status) {
        setEmbeddingStatus(payload.status);
      } else {
        await loadEmbeddingStatus();
      }

      if (!response.ok) {
        return {
          success: false,
          message:
            payload.message ||
            "Unable to embed documents. Keyword retrieval is still available.",
        };
      }

      await loadDocuments();

      return {
        success: true,
        message: payload.message || "Documents embedded successfully.",
      };
    } catch {
      return {
        success: false,
        message:
          "Unable to embed documents. Check your Supabase and provider setup.",
      };
    } finally {
      setIsEmbedding(false);
    }
  }

  return (
    <main className="min-h-screen bg-stone-50 text-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex flex-col gap-6 border-b border-stone-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-medium uppercase tracking-[0.22em] text-teal-700">
              Portfolio MVP
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-normal text-zinc-950 sm:text-5xl">
              KnowledgeBase RAG Assistant
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600">
              Ask questions against internal documents, retrieve
              semantically matched sources when embeddings are ready, and
              preview a grounded answer with citations.
            </p>
          </div>

          <dl className="grid w-full gap-3 sm:grid-cols-3 lg:max-w-xl">
            <Metric label="Documents" value={documents.length.toString()} />
            <Metric label="Retrieval" value="Semantic + fallback" />
            <Metric
              label="Data source"
              value={dataSource === "supabase" ? "Supabase" : "Local sample"}
            />
          </dl>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(280px,360px)_1fr] lg:items-start">
          <DocumentLibraryPanel
            dataSource={dataSource}
            documents={documents}
            isLoading={isLoadingDocuments}
            isSeeding={isSeeding}
            isEmbedding={isEmbedding}
            isSupabaseConfigured={isSupabaseConfigured}
            embeddingStatus={embeddingStatus}
            libraryError={libraryError}
            onAddDocument={addDocument}
            onEmbedDocuments={embedDocuments}
            onSeedDocuments={seedDocuments}
          />
          <ChatPanel
            dataSource={dataSource}
            documents={documents}
            embeddingStatus={embeddingStatus}
            isLoadingDocuments={isLoadingDocuments}
          />
        </div>
      </div>
    </main>
  );
}

type MetricProps = {
  label: string;
  value: string;
};

function Metric({ label, value }: MetricProps) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white px-4 py-3 shadow-sm">
      <dt className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
        {label}
      </dt>
      <dd className="mt-2 text-lg font-semibold text-zinc-950">{value}</dd>
    </div>
  );
}
