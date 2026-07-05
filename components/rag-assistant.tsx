"use client";

import { useCallback, useEffect, useState } from "react";
import { ChatPanel, type ChatStatus } from "@/components/chat-panel";
import { DocumentLibraryPanel } from "@/components/document-library-panel";
import { PipelineVisualization } from "@/components/pipeline-visualization";
import { SourceCitationCard } from "@/components/source-citation-card";
import {
  sampleDocuments,
  type KnowledgeDocument,
  type RagPreviewResult,
} from "@/lib/rag";
import type { DocumentInput } from "@/lib/validations";

type DataSource = "local" | "supabase";
type WorkspaceTab = "ask" | "documents" | "retrieval" | "sources";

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

const workspaceTabs: Array<{
  id: WorkspaceTab;
  label: string;
  description: string;
}> = [
  {
    id: "ask",
    label: "Ask",
    description: "Ask grounded questions and review cited answers.",
  },
  {
    id: "documents",
    label: "Documents",
    description: "Manage the Supabase-backed knowledge library.",
  },
  {
    id: "retrieval",
    label: "Retrieval",
    description: "Inspect the RAG pipeline and embedding readiness.",
  },
  {
    id: "sources",
    label: "Sources",
    description: "Review the latest evidence returned by retrieval.",
  },
];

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
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("ask");
  const [latestResult, setLatestResult] = useState<RagPreviewResult | null>(
    null,
  );
  const [chatStatus, setChatStatus] = useState<ChatStatus>("empty");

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
    <main className="min-h-screen bg-[#F7F2EA] text-[#1F1A17]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 py-6 sm:px-8 lg:px-10">
        <HeroSection
          dataSource={dataSource}
          documentCount={documents.length}
          embeddingStatus={embeddingStatus}
        />

        <section className="rounded-lg border border-[#E2D6C5] bg-[#EFE6D8] p-3 shadow-[0_24px_80px_rgba(53,42,31,0.10)]">
          <div className="sticky top-3 z-20 rounded-lg border border-[#D8CCBC] bg-[#F7F2EA]/95 p-2 backdrop-blur">
            <div className="grid gap-2 sm:grid-cols-4" role="tablist">
              {workspaceTabs.map((tab) => (
                <button
                  aria-selected={activeTab === tab.id}
                  className={`rounded-lg px-4 py-3 text-left transition ${
                    activeTab === tab.id
                      ? "bg-[#1F1A17] text-[#FFF9F2] shadow-sm"
                      : "bg-transparent text-zinc-700 hover:bg-[#F4EDE3]"
                  }`}
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  role="tab"
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  type="button"
                >
                  <span className="block text-sm font-semibold">{tab.label}</span>
                  <span
                    className={`mt-1 block text-xs leading-5 ${
                      activeTab === tab.id ? "text-[#EDE4D6]" : "text-zinc-500"
                    }`}
                  >
                    {tab.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-2 pt-5 sm:p-4 sm:pt-6">
            <TabPanel active={activeTab === "ask"}>
              <ChatPanel
                documents={documents}
                embeddingStatus={embeddingStatus}
                isLoadingDocuments={isLoadingDocuments}
                onResultChange={setLatestResult}
                onStatusChange={setChatStatus}
              />
            </TabPanel>

            <TabPanel active={activeTab === "documents"}>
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
            </TabPanel>

            <TabPanel active={activeTab === "retrieval"}>
              <RetrievalPanel
                chatStatus={chatStatus}
                dataSource={dataSource}
                documentCount={documents.length}
                embeddingStatus={embeddingStatus}
                isSupabaseConfigured={isSupabaseConfigured}
                latestResult={latestResult}
              />
            </TabPanel>

            <TabPanel active={activeTab === "sources"}>
              <SourcesPanel latestResult={latestResult} />
            </TabPanel>
          </div>
        </section>
      </div>
    </main>
  );
}

function HeroSection({
  dataSource,
  documentCount,
  embeddingStatus,
}: {
  dataSource: DataSource;
  documentCount: number;
  embeddingStatus: EmbeddingStatus | null;
}) {
  return (
    <header className="rounded-lg border border-[#E2D6C5] bg-[#F4EDE3] p-6 shadow-[0_24px_80px_rgba(53,42,31,0.08)] sm:p-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.65fr)] lg:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-teal-800">
            Internal Knowledge Assistant
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-normal text-[#1F1A17] sm:text-5xl lg:text-6xl">
            KnowledgeBase RAG Assistant
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-zinc-700 sm:text-lg">
            Ask questions across internal documents with semantic retrieval,
            grounded answers, and source citations.
          </p>
        </div>

        <dl className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <Metric label="Documents" value={documentCount.toString()} />
          <Metric
            label="Data source"
            value={dataSource === "supabase" ? "Supabase" : "Local sample"}
          />
          <Metric
            label="Retrieval"
            value={
              embeddingStatus?.isSemanticReady
                ? "Semantic ready"
                : "Keyword fallback"
            }
          />
        </dl>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <FeatureCard
          body="Embeds document chunks and retrieves the most relevant passages when semantic search is ready."
          label="Semantic Retrieval"
          tone="mint"
        />
        <FeatureCard
          body="Every supported answer stays attached to the source chunks used to ground it."
          label="Source Citations"
          tone="lavender"
        />
        <FeatureCard
          body="Persists documents and chunks in Supabase while retaining a local sample fallback."
          label="Supabase Knowledge Base"
          tone="sand"
        />
      </div>
    </header>
  );
}

function RetrievalPanel({
  chatStatus,
  dataSource,
  documentCount,
  embeddingStatus,
  isSupabaseConfigured,
  latestResult,
}: {
  chatStatus: ChatStatus;
  dataSource: DataSource;
  documentCount: number;
  embeddingStatus: EmbeddingStatus | null;
  isSupabaseConfigured: boolean;
  latestResult: RagPreviewResult | null;
}) {
  const sourceCount = latestResult?.sources.length ?? 0;
  const queryTermCount = latestResult?.queryTerms.length ?? 0;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <PipelineVisualization
        queryTermCount={queryTermCount}
        sourceCount={sourceCount}
        status={chatStatus}
      />

      <section className="rounded-lg border border-[#D7D1E6] bg-[#F3F0F7] p-5 shadow-[0_18px_50px_rgba(53,42,31,0.08)]">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
          Retrieval health
        </p>
        <h2 className="mt-1 text-2xl font-semibold text-zinc-950">
          Search readiness
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Semantic vector search is used when Supabase and embeddings are ready.
          Keyword fallback remains available for coverage and reliability.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <StatusCard
            label="Data source"
            value={dataSource === "supabase" ? "Supabase connected" : "Local sample mode"}
          />
          <StatusCard
            label="Supabase"
            value={isSupabaseConfigured ? "Connected" : "Not connected"}
          />
          <StatusCard
            label="Semantic search"
            value={
              embeddingStatus?.isSemanticReady ? "Ready" : "Waiting for embeddings"
            }
          />
          <StatusCard
            label="Chunks embedded"
            value={`${embeddingStatus?.embeddedChunks ?? 0} / ${
              embeddingStatus?.totalChunks ?? 0
            }`}
          />
          <StatusCard
            label="Provider"
            value={embeddingStatus?.provider ?? "Keyword fallback"}
          />
          <StatusCard label="Documents" value={documentCount.toString()} />
        </div>
      </section>

      <section className="rounded-lg border border-[#C8DDCF] bg-[#DDEBE4] p-5 xl:col-span-2">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-800">
          Fallback strategy
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <ExplainerCard
            title="1. Retrieve"
            body="The app first tries semantic vector search against embedded chunks in Supabase."
          />
          <ExplainerCard
            title="2. Guard"
            body="Coverage checks prevent weak or unrelated sources from producing an answer."
          />
          <ExplainerCard
            title="3. Fallback"
            body="If embeddings are unavailable or weak, keyword retrieval keeps the demo usable."
          />
        </div>
      </section>
    </div>
  );
}

function SourcesPanel({
  latestResult,
}: {
  latestResult: RagPreviewResult | null;
}) {
  const sources = latestResult?.sources ?? [];

  return (
    <section className="rounded-lg border border-[#D7D1E6] bg-[#F3F0F7] p-5 shadow-[0_18px_50px_rgba(53,42,31,0.08)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
            Evidence
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-zinc-950">
            Latest retrieved sources
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Source cards show the passages used for the most recent grounded
            answer, including chunk index and similarity score when available.
          </p>
        </div>

        {latestResult ? (
          <div className="flex flex-wrap gap-2">
            <StatusPill
              value={
                latestResult.retrievalMethod === "semantic"
                  ? "Semantic vector search"
                  : "Keyword fallback"
              }
            />
            <StatusPill value={`${sources.length} sources`} />
          </div>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4">
        {sources.length > 0 ? (
          sources.map((source, index) => (
            <SourceCitationCard
              index={index}
              key={`${source.document.id}-${source.chunkIndex ?? index}`}
              source={source}
            />
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-[#CFC4B5] bg-[#FBF6EE] p-6 text-sm leading-6 text-zinc-600">
            Ask a supported question to populate the latest source evidence.
            Unsupported questions intentionally leave this area empty.
          </div>
        )}
      </div>
    </section>
  );
}

function TabPanel({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <div aria-hidden={!active} className={active ? "block" : "hidden"}>
      {children}
    </div>
  );
}

function FeatureCard({
  body,
  label,
  tone,
}: {
  body: string;
  label: string;
  tone: "mint" | "lavender" | "sand";
}) {
  const tones = {
    mint: "border-[#C8DDCF] bg-[#DDEBE4]",
    lavender: "border-[#C9C2DE] bg-[#D9D4E8]",
    sand: "border-[#D6C8B8] bg-[#EFE6D8]",
  };

  return (
    <article className={`rounded-lg border p-5 ${tones[tone]}`}>
      <h2 className="text-base font-semibold text-[#1F1A17]">{label}</h2>
      <p className="mt-3 text-sm leading-6 text-zinc-700">{body}</p>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
        {label}
      </dt>
      <dd className="mt-2 text-lg font-semibold text-zinc-950">{value}</dd>
    </div>
  );
}

function StatusCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#D7D1E6] bg-[#FBF6EE] p-4">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-semibold text-zinc-950">
        {value}
      </p>
    </div>
  );
}

function ExplainerCard({ body, title }: { body: string; title: string }) {
  return (
    <article className="rounded-lg border border-[#B8D6C9] bg-[#FBF6EE] p-4">
      <h3 className="text-sm font-semibold text-teal-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-zinc-700">{body}</p>
    </article>
  );
}

function StatusPill({ value }: { value: string }) {
  return (
    <span className="rounded-full bg-[#FBF6EE] px-3 py-1 text-xs font-medium text-zinc-700 ring-1 ring-[#D6C8B8]">
      {value}
    </span>
  );
}
