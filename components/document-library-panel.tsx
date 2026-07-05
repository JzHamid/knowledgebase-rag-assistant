import type { KnowledgeDocument } from "@/lib/rag";

type DocumentLibraryPanelProps = {
  documents: KnowledgeDocument[];
};

export function DocumentLibraryPanel({ documents }: DocumentLibraryPanelProps) {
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
          Five local sample documents are bundled into this Phase 1 demo.
        </p>
      </div>

      <div className="grid gap-3">
        {documents.map((document) => (
          <article
            className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
            key={document.id}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-950">
                  {document.title}
                </h3>
                <p className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-zinc-500">
                  {document.category}
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                Local
              </span>
            </div>

            <p className="mt-3 text-sm leading-6 text-zinc-600">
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
        ))}
      </div>
    </aside>
  );
}
