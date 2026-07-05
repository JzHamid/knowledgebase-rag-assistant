import { ChatPanel } from "@/components/chat-panel";
import { DocumentLibraryPanel } from "@/components/document-library-panel";
import { sampleDocuments } from "@/lib/rag";

export default function Home() {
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
              Ask questions against bundled internal documents, retrieve
              keyword-matched sources, and preview a grounded answer with
              citations.
            </p>
          </div>

          <dl className="grid w-full gap-3 sm:grid-cols-3 lg:max-w-xl">
            <Metric label="Documents" value={sampleDocuments.length.toString()} />
            <Metric label="Retrieval" value="Keyword" />
            <Metric label="Environment" value="Local" />
          </dl>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(280px,360px)_1fr] lg:items-start">
          <DocumentLibraryPanel documents={sampleDocuments} />
          <ChatPanel />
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
