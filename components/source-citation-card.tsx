import type { RetrievedSource } from "@/lib/rag";

type SourceCitationCardProps = {
  source: RetrievedSource;
  index: number;
};

export function SourceCitationCard({ source, index }: SourceCitationCardProps) {
  return (
    <article className="rounded-lg border border-stone-200 bg-stone-50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
            Source {index + 1} ·{" "}
            {source.retrievalMethod === "semantic"
              ? "Semantic retrieval"
              : "Keyword fallback"}
          </p>
          <h3 className="mt-1 text-base font-semibold text-zinc-950">
            {source.document.title}
          </h3>
        </div>
        <div className="flex gap-2 text-xs font-medium">
          <span className="rounded-full bg-white px-2.5 py-1 text-zinc-600 ring-1 ring-stone-200">
            {source.relevance} relevance
          </span>
          <span className="rounded-full bg-white px-2.5 py-1 text-zinc-600 ring-1 ring-stone-200">
            Score {source.score}
          </span>
          {typeof source.similarity === "number" ? (
            <span className="rounded-full bg-white px-2.5 py-1 text-zinc-600 ring-1 ring-stone-200">
              Similarity {source.similarity.toFixed(3)}
            </span>
          ) : null}
          {typeof source.chunkIndex === "number" ? (
            <span className="rounded-full bg-white px-2.5 py-1 text-zinc-600 ring-1 ring-stone-200">
              Chunk {source.chunkIndex}
            </span>
          ) : null}
        </div>
      </div>

      <blockquote className="mt-4 border-l-4 border-teal-500 pl-4 text-sm leading-6 text-zinc-700">
        {source.excerpt}
      </blockquote>

      {source.matchedTerms.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {source.matchedTerms.map((term) => (
            <span
              className="rounded-full bg-teal-100 px-2.5 py-1 text-xs font-medium text-teal-900"
              key={term}
            >
              {term}
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}
