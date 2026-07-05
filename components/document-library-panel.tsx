"use client";

import { type FormEvent, useState } from "react";
import type { KnowledgeDocument } from "@/lib/rag";
import type { DocumentInput } from "@/lib/validations";

type DocumentLibraryPanelProps = {
  documents: KnowledgeDocument[];
  dataSource: "local" | "supabase";
  isLoading: boolean;
  isSeeding: boolean;
  isEmbedding: boolean;
  isSupabaseConfigured: boolean;
  embeddingStatus: {
    isEmbeddingConfigured: boolean;
    provider: "gemini" | "openai" | null;
    model: string | null;
    totalChunks: number;
    embeddedChunks: number;
    isSemanticReady: boolean;
  } | null;
  libraryError: string;
  onAddDocument: (input: DocumentInput) => Promise<{
    success: boolean;
    message: string;
  }>;
  onEmbedDocuments: () => Promise<{
    success: boolean;
    message: string;
  }>;
  onSeedDocuments: () => Promise<{
    success: boolean;
    message: string;
  }>;
};

export function DocumentLibraryPanel({
  documents,
  dataSource,
  isLoading,
  isSeeding,
  isEmbedding,
  isSupabaseConfigured,
  embeddingStatus,
  libraryError,
  onAddDocument,
  onEmbedDocuments,
  onSeedDocuments,
}: DocumentLibraryPanelProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [seedMessage, setSeedMessage] = useState("");
  const [embedMessage, setEmbedMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsAdding(true);
    setFormMessage("");

    const result = await onAddDocument({
      title,
      description,
      content,
    });

    setFormMessage(result.message);
    setIsAdding(false);

    if (result.success) {
      setTitle("");
      setDescription("");
      setContent("");
    }
  }

  async function handleSeed() {
    setSeedMessage("");
    const result = await onSeedDocuments();
    setSeedMessage(result.message);
  }

  async function handleEmbed() {
    setEmbedMessage("");
    const result = await onEmbedDocuments();
    setEmbedMessage(result.message);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] p-5">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
          Documents
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-zinc-950">
          Knowledge base library
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
          Add internal notes, seed the sample knowledge base, and embed chunks
          so semantic vector search can retrieve stronger evidence.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(300px,420px)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section className="rounded-lg border border-[#C8DDCF] bg-[#DDEBE4] p-5">
            <h3 className="text-base font-semibold text-zinc-950">
              Retrieval status
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <DataSourceBadge dataSource={dataSource} />
              <StatusBadge
                tone={embeddingStatus?.isSemanticReady ? "success" : "warning"}
                value={
                  embeddingStatus?.isSemanticReady
                    ? "Semantic search ready"
                    : "Keyword fallback available"
                }
              />
              <StatusBadge
                tone="neutral"
                value={`${embeddingStatus?.embeddedChunks ?? 0} / ${
                  embeddingStatus?.totalChunks ?? 0
                } chunks embedded`}
              />
              {embeddingStatus?.provider ? (
                <StatusBadge
                  tone="neutral"
                  value={`${embeddingStatus.provider}: ${embeddingStatus.model}`}
                />
              ) : null}
            </div>

            {isSupabaseConfigured ? (
              <button
                className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-semibold text-[#FFF9F2] transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:bg-teal-400"
                disabled={isEmbedding}
                onClick={handleEmbed}
                type="button"
              >
                {isEmbedding ? "Embedding documents" : "Embed documents"}
              </button>
            ) : null}

            {!embeddingStatus?.isEmbeddingConfigured ? (
              <p className="mt-3 rounded-lg border border-[#D8BD82] bg-[#FFF4D8] px-3 py-2 text-sm leading-6 text-amber-950">
                Add an embedding key to enable semantic search. Keyword
                fallback remains available.
              </p>
            ) : null}

            {embedMessage ? (
              <p className="mt-3 rounded-lg border border-[#B8D6C9] bg-[#FBF6EE] px-3 py-2 text-sm leading-6 text-zinc-700">
                {embedMessage}
              </p>
            ) : null}
          </section>

          <section className="rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-zinc-950">
                  Add manual document
                </h3>
                <p className="mt-1 text-sm leading-6 text-zinc-600">
                  Paste source text to save and chunk it in Supabase.
                </p>
              </div>
              <DataSourceBadge dataSource={dataSource} />
            </div>

            <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
              <label className="block">
                <span className="text-sm font-medium text-zinc-700">Title</span>
                <input
                  className="mt-1 h-10 w-full rounded-lg border border-[#D6C8B8] bg-[#F7F2EA] px-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-teal-600 focus:bg-[#FFF9F2] focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-stone-100"
                  disabled={!isSupabaseConfigured || isAdding}
                  maxLength={120}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Internal process note"
                  required
                  value={title}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-zinc-700">
                  Description
                </span>
                <input
                  className="mt-1 h-10 w-full rounded-lg border border-[#D6C8B8] bg-[#F7F2EA] px-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-teal-600 focus:bg-[#FFF9F2] focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-stone-100"
                  disabled={!isSupabaseConfigured || isAdding}
                  maxLength={300}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Short summary"
                  value={description}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-zinc-700">
                  Content
                </span>
                <textarea
                  className="mt-1 min-h-36 w-full resize-none rounded-lg border border-[#D6C8B8] bg-[#F7F2EA] px-3 py-2 text-sm leading-6 text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-teal-600 focus:bg-[#FFF9F2] focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-stone-100"
                  disabled={!isSupabaseConfigured || isAdding}
                  maxLength={20000}
                  minLength={20}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Paste the internal knowledge base text..."
                  required
                  value={content}
                />
              </label>

              <button
                className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-[#1F1A17] px-4 text-sm font-semibold text-[#FFF9F2] transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
                disabled={!isSupabaseConfigured || isAdding}
                type="submit"
              >
                {isAdding ? "Adding document" : "Add document"}
              </button>
            </form>

            {!isSupabaseConfigured ? (
              <p className="mt-3 rounded-lg border border-[#D8BD82] bg-[#FFF4D8] px-3 py-2 text-sm leading-6 text-amber-950">
                Supabase is not connected. Local sample documents are ready to
                use.
              </p>
            ) : null}

            {formMessage ? (
              <p className="mt-3 rounded-lg border border-[#D6C8B8] bg-[#F7F2EA] px-3 py-2 text-sm leading-6 text-zinc-700">
                {formMessage}
              </p>
            ) : null}
          </section>

          {isSupabaseConfigured && documents.length === 0 ? (
            <section className="rounded-lg border border-teal-200 bg-teal-50 p-5">
              <h3 className="text-base font-semibold text-teal-950">
                Seed sample documents
              </h3>
              <p className="mt-1 text-sm leading-6 text-teal-900">
                Your Supabase library is empty. Add the five sample documents
                for a fast workspace start.
              </p>
              <button
                className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:bg-teal-400"
                disabled={isSeeding}
                onClick={handleSeed}
                type="button"
              >
                {isSeeding ? "Seeding documents" : "Seed sample documents"}
              </button>
              {seedMessage ? (
                <p className="mt-3 text-sm leading-6 text-teal-950">
                  {seedMessage}
                </p>
              ) : null}
            </section>
          ) : null}

          {libraryError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm leading-6 text-rose-800">
              {libraryError}
            </p>
          ) : null}
        </div>

        <section className="rounded-lg border border-[#D7D1E6] bg-[#F3F0F7] p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-xl font-semibold text-zinc-950">
                Library documents
              </h3>
              <p className="mt-1 text-sm leading-6 text-zinc-600">
                Current sources available to retrieval.
              </p>
            </div>
            <StatusBadge tone="neutral" value={`${documents.length} documents`} />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {isLoading ? (
              <LibrarySkeleton />
            ) : documents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CFC4B5] bg-[#FBF6EE] p-4 text-sm leading-6 text-zinc-600 lg:col-span-2">
                No documents found. Add one manually or seed sample documents.
              </div>
            ) : (
              documents.map((document) => (
                <article
                  className="min-w-0 rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] p-4"
                  key={document.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="break-words text-base font-semibold text-zinc-950">
                        {document.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-zinc-500">
                        {document.category}
                      </p>
                    </div>
                    <DataSourceBadge dataSource={dataSource} />
                  </div>

                  <p className="mt-3 break-words text-sm leading-6 text-zinc-600">
                    {document.summary}
                  </p>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs text-zinc-500">
                    <div>
                      <dt className="font-medium text-zinc-700">Owner</dt>
                      <dd className="mt-1">{document.owner}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-zinc-700">Updated</dt>
                      <dd className="mt-1">{document.updatedAt}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-zinc-700">Chunks</dt>
                      <dd className="mt-1">{document.chunks?.length ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-zinc-700">Source</dt>
                      <dd className="mt-1">
                        {document.sourceType ?? dataSource}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {document.keywords.slice(0, 4).map((keyword) => (
                      <span
                        className="rounded-full bg-[#F4EDE3] px-2.5 py-1 text-xs text-zinc-600 ring-1 ring-[#E2D6C5]"
                        key={keyword}
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function DataSourceBadge({ dataSource }: { dataSource: "local" | "supabase" }) {
  return (
    <span
      className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${
        dataSource === "supabase"
          ? "bg-emerald-100 text-emerald-900"
          : "bg-[#FFF4D8] text-amber-900"
      }`}
    >
      {dataSource === "supabase" ? "Supabase connected" : "Local sample"}
    </span>
  );
}

function StatusBadge({
  tone,
  value,
}: {
  tone: "success" | "warning" | "neutral";
  value: string;
}) {
  const classes = {
    success: "bg-emerald-100 text-emerald-900",
    warning: "bg-[#FFF4D8] text-amber-900",
    neutral: "bg-[#F4EDE3] text-zinc-700 ring-1 ring-[#E2D6C5]",
  };

  return (
    <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${classes[tone]}`}>
      {value}
    </span>
  );
}

function LibrarySkeleton() {
  return (
    <>
      {[0, 1, 2, 3].map((item) => (
        <div
          className="rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] p-4"
          key={item}
        >
          <div className="h-4 w-2/3 animate-pulse rounded bg-[#D9D4E8]" />
          <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#E2D6C5]" />
          <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[#DDEBE4]" />
        </div>
      ))}
    </>
  );
}
