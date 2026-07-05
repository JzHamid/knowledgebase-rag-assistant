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
    <aside className="space-y-5">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
          Knowledge base
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-zinc-950">
          Document library
        </h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          {dataSource === "supabase"
            ? "Documents are loaded from the connected Supabase library."
            : "Local sample documents are active for this demo session."}
        </p>
      </div>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <h3 className="text-base font-semibold text-zinc-950">
          Retrieval status
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <DataSourceBadge dataSource={dataSource} />
          <StatusBadge
            tone={embeddingStatus?.isSemanticReady ? "success" : "warning"}
            value={
              embeddingStatus?.isSemanticReady
                ? "Semantic vector search"
                : "Keyword fallback"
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
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-md bg-teal-800 px-4 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:bg-teal-400"
            disabled={isEmbedding}
            onClick={handleEmbed}
            type="button"
          >
            {isEmbedding ? "Embedding documents" : "Embed documents"}
          </button>
        ) : null}

        {!embeddingStatus?.isEmbeddingConfigured ? (
          <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-900">
            Semantic search needs an embedding key. Keyword fallback remains
            available for the demo.
          </p>
        ) : null}

        {embedMessage ? (
          <p className="mt-3 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm leading-6 text-zinc-700">
            {embedMessage}
          </p>
        ) : null}
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-zinc-950">
              Add manual document
            </h3>
            <p className="mt-1 text-sm leading-6 text-zinc-600">
              Add internal knowledge base text to the Supabase library.
            </p>
          </div>
          <DataSourceBadge dataSource={dataSource} />
        </div>

        <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm font-medium text-zinc-700">Title</span>
            <input
              className="mt-1 h-10 w-full rounded-md border border-stone-300 bg-stone-50 px-3 text-sm text-zinc-950 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-stone-100"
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
              className="mt-1 h-10 w-full rounded-md border border-stone-300 bg-stone-50 px-3 text-sm text-zinc-950 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-stone-100"
              disabled={!isSupabaseConfigured || isAdding}
              maxLength={300}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Short summary"
              value={description}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-700">Content</span>
            <textarea
              className="mt-1 min-h-28 w-full resize-none rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-sm leading-6 text-zinc-950 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-stone-100"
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
            className="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-zinc-950 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
            disabled={!isSupabaseConfigured || isAdding}
            type="submit"
          >
            {isAdding ? "Adding document" : "Add document"}
          </button>
        </form>

        {!isSupabaseConfigured ? (
          <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-900">
            Supabase is not connected. The local sample library is still ready
            to use.
          </p>
        ) : null}

        {formMessage ? (
          <p className="mt-3 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm leading-6 text-zinc-700">
            {formMessage}
          </p>
        ) : null}
      </section>

      {isSupabaseConfigured && documents.length === 0 ? (
        <section className="rounded-lg border border-teal-200 bg-teal-50 p-4">
          <h3 className="text-base font-semibold text-teal-950">
            Seed demo documents
          </h3>
          <p className="mt-1 text-sm leading-6 text-teal-900">
            Your Supabase library is empty. Add the five sample documents for a
            quick portfolio demo.
          </p>
          <button
            className="mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-md bg-teal-800 px-4 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:bg-teal-400"
            disabled={isSeeding}
            onClick={handleSeed}
            type="button"
          >
            {isSeeding ? "Seeding documents" : "Seed demo documents"}
          </button>
          {seedMessage ? (
            <p className="mt-3 text-sm leading-6 text-teal-950">
              {seedMessage}
            </p>
          ) : null}
        </section>
      ) : null}

      {libraryError ? (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm leading-6 text-rose-800">
          {libraryError}
        </p>
      ) : null}

      <div className="grid gap-3">
        {isLoading ? (
          <LibrarySkeleton />
        ) : documents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-stone-300 bg-white p-4 text-sm leading-6 text-zinc-600">
            No documents found. Add one manually or seed demo documents.
          </div>
        ) : (
          documents.map((document) => (
            <article
              className="min-w-0 rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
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
                  <dd className="mt-1">{document.sourceType ?? dataSource}</dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2">
                {document.keywords.slice(0, 4).map((keyword) => (
                  <span
                    className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-zinc-600"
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
    </aside>
  );
}

function DataSourceBadge({ dataSource }: { dataSource: "local" | "supabase" }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        dataSource === "supabase"
          ? "bg-emerald-100 text-emerald-900"
          : "bg-amber-100 text-amber-900"
      }`}
    >
      {dataSource === "supabase" ? "Supabase" : "Local sample"}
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
    warning: "bg-amber-100 text-amber-900",
    neutral: "bg-stone-100 text-zinc-700",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${classes[tone]}`}>
      {value}
    </span>
  );
}

function LibrarySkeleton() {
  return (
    <>
      {[0, 1, 2].map((item) => (
        <div
          className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
          key={item}
        >
          <div className="h-4 w-2/3 animate-pulse rounded bg-stone-200" />
          <div className="mt-3 h-3 w-full animate-pulse rounded bg-stone-200" />
          <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-stone-200" />
        </div>
      ))}
    </>
  );
}
