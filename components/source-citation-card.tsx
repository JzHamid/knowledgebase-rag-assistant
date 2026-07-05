import type { RetrievedSource } from "@/lib/rag";

type SourceCitationCardProps = {
  source: RetrievedSource;
  index: number;
};

export function SourceCitationCard({ source, index }: SourceCitationCardProps) {
  return (
    <article className="min-w-0 rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] p-4 shadow-[0_10px_30px_rgba(53,42,31,0.06)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
            Source {index + 1} -{" "}
            {source.retrievalMethod === "semantic"
              ? "Semantic vector search"
              : "Keyword fallback"}
          </p>
          <h3 className="mt-1 break-words text-base font-semibold text-zinc-950">
            {source.document.title}
          </h3>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-medium sm:justify-end">
          <span className="rounded-full bg-[#DDEBE4] px-2.5 py-1 text-teal-900 ring-1 ring-[#B8D6C9]">
            {source.relevance} relevance
          </span>
          <span className="rounded-full bg-[#F4EDE3] px-2.5 py-1 text-zinc-600 ring-1 ring-[#E2D6C5]">
            Score {source.score}
          </span>
          {typeof source.similarity === "number" ? (
            <span className="rounded-full bg-[#F3F0F7] px-2.5 py-1 text-zinc-600 ring-1 ring-[#D7D1E6]">
              Similarity {source.similarity.toFixed(3)}
            </span>
          ) : null}
          {typeof source.chunkIndex === "number" ? (
            <span className="rounded-full bg-[#FFF9F2] px-2.5 py-1 text-zinc-600 ring-1 ring-[#E2D6C5]">
              Chunk {source.chunkIndex}
            </span>
          ) : null}
        </div>
      </div>

      <blockquote className="mt-4 break-words rounded-lg border-l-4 border-teal-600 bg-[#F7F2EA] px-4 py-3 text-sm leading-6 text-zinc-700">
        {source.excerpt}
      </blockquote>

      {source.matchedTerms.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {source.matchedTerms.map((term) => (
            <span
              className="rounded-full bg-[#DDEBE4] px-2.5 py-1 text-xs font-medium text-teal-900"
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
