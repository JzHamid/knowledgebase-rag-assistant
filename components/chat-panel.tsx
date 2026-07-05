"use client";

import { type FormEvent, useMemo, useState } from "react";
import {
  runKeywordRetrieval,
  type KnowledgeDocument,
  type RagPreviewResult,
} from "@/lib/rag";
import { SourceCitationCard } from "./source-citation-card";

export type ChatStatus =
  | "empty"
  | "loading"
  | "answered"
  | "no-source"
  | "error";

const suggestedQuestions = [
  "What is the refund policy for billing errors?",
  "How do we escalate an urgent support issue?",
  "What needs to happen during client onboarding?",
];

type ChatPanelProps = {
  documents: KnowledgeDocument[];
  embeddingStatus: {
    isSemanticReady: boolean;
  } | null;
  isLoadingDocuments: boolean;
  onResultChange?: (result: RagPreviewResult | null) => void;
  onStatusChange?: (status: ChatStatus) => void;
};

export function ChatPanel({
  documents,
  embeddingStatus,
  isLoadingDocuments,
  onResultChange,
  onStatusChange,
}: ChatPanelProps) {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<ChatStatus>("empty");
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<RagPreviewResult | null>(null);

  const activeQuestion = result?.question ?? question;

  const answerHeading = useMemo(() => {
    if (status === "loading") {
      return "Retrieving sources";
    }

    if (status === "answered") {
      return "Grounded answer";
    }

    if (status === "no-source") {
      return "No reliable source";
    }

    if (status === "error") {
      return "Question needed";
    }

    return "Ready";
  }, [status]);

  function updateStatus(nextStatus: ChatStatus) {
    setStatus(nextStatus);
    onStatusChange?.(nextStatus);
  }

  function updateResult(nextResult: RagPreviewResult | null) {
    setResult(nextResult);
    onResultChange?.(nextResult);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (trimmedQuestion.length === 0) {
      updateStatus("error");
      setErrorMessage("Enter a question before running retrieval.");
      updateResult(null);
      return;
    }

    updateStatus("loading");
    setErrorMessage("");
    updateResult({
      question: trimmedQuestion,
      sources: [],
      answer: "",
      queryTerms: [],
      retrievalMethod: "keyword",
    });

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: trimmedQuestion }),
      });
      const nextResult = (await response.json()) as RagPreviewResult & {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(nextResult.message || "Retrieval failed.");
      }

      updateResult(nextResult);
      updateStatus(nextResult.sources.length > 0 ? "answered" : "no-source");
    } catch {
      const nextResult = runKeywordRetrieval(trimmedQuestion, documents);
      updateResult(nextResult);
      updateStatus(nextResult.sources.length > 0 ? "answered" : "no-source");
    }
  }

  function applySuggestedQuestion(nextQuestion: string) {
    setQuestion(nextQuestion);
    updateStatus("empty");
    setErrorMessage("");
    updateResult(null);
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="rounded-lg border border-[#E2D6C5] bg-[#FBF6EE] p-5 shadow-[0_18px_50px_rgba(53,42,31,0.08)]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
              Ask
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-zinc-950">
              Question panel
            </h2>
          </div>
          <span className="w-fit rounded-full bg-[#DDEBE4] px-3 py-1 text-xs font-semibold text-teal-900">
            {embeddingStatus?.isSemanticReady
              ? "Semantic vector search"
              : "Keyword fallback"}
          </span>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm font-medium text-zinc-700">
              Knowledge base question
            </span>
            <textarea
              className="mt-2 min-h-40 w-full resize-none rounded-lg border border-[#D6C8B8] bg-[#F7F2EA] px-4 py-3 text-base leading-7 text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-teal-600 focus:bg-[#FFF9F2] focus:ring-4 focus:ring-teal-100"
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about refunds, onboarding, handoff, escalation, or reporting..."
              value={question}
            />
          </label>

          {errorMessage ? (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((suggestedQuestion) => (
                <button
                  className="rounded-full border border-[#D6C8B8] bg-[#FFF9F2] px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-teal-500 hover:bg-[#DDEBE4] hover:text-teal-900"
                  key={suggestedQuestion}
                  onClick={() => applySuggestedQuestion(suggestedQuestion)}
                  type="button"
                >
                  {suggestedQuestion}
                </button>
              ))}
            </div>

            <button
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1F1A17] px-5 text-sm font-semibold text-[#FFF9F2] transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
              disabled={status === "loading" || isLoadingDocuments}
              type="submit"
            >
              {status === "loading" ? "Running retrieval" : "Ask knowledge base"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-[#D7D1E6] bg-[#F3F0F7] p-5 shadow-[0_18px_50px_rgba(53,42,31,0.08)]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
              Answer
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-zinc-950">
              {answerHeading}
            </h2>
          </div>
          {activeQuestion ? (
            <p className="max-w-sm text-sm leading-6 text-zinc-500">
              {activeQuestion}
            </p>
          ) : null}
        </div>

        <AnswerState status={status} result={result} />
      </section>
    </div>
  );
}

type AnswerStateProps = {
  status: ChatStatus;
  result: RagPreviewResult | null;
};

function AnswerState({ status, result }: AnswerStateProps) {
  if (status === "empty") {
    return (
      <div className="mt-5 rounded-lg border border-dashed border-[#CFC4B5] bg-[#F7F2EA] p-5 text-sm leading-6 text-zinc-600">
        Ask about the current document library to see retrieved sources,
        citations, and a grounded answer.
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="mt-5 space-y-3">
        <div className="h-4 w-3/4 animate-pulse rounded bg-[#D9D4E8]" />
        <div className="h-4 w-full animate-pulse rounded bg-[#E2D6C5]" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-[#DDEBE4]" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-5 text-sm leading-6 text-rose-800">
        The assistant needs a question before it can retrieve source passages.
      </div>
    );
  }

  if (status === "no-source") {
    return (
      <div className="mt-5 rounded-lg border border-[#D8BD82] bg-[#FFF4D8] p-5 text-sm leading-6 text-amber-950">
        <h3 className="text-base font-semibold text-amber-950">
          No reliable source found
        </h3>
        <p className="mt-2">
          {result?.answer ||
            "I could not find enough information in the knowledge base to answer that."}
        </p>
        <p className="mt-3 text-amber-800">
          Try adding a document about this topic, or ask about onboarding,
          refunds, support escalation, handoff, reporting, or follow-up.
        </p>
      </div>
    );
  }

  if (!result) {
    return null;
  }

  return (
      <div className="mt-5 space-y-5">
      <div className="rounded-lg border border-[#B8D6C9] bg-[#DDEBE4] p-5">
        <p className="whitespace-pre-line text-sm leading-7 text-emerald-950">
          {result.answer}
        </p>
      </div>

      <div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Source citations
          </h3>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-[#FBF6EE] px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-[#E2D6C5]">
              {result.retrievalMethod === "semantic"
                ? "Semantic vector search"
                : "Keyword fallback"}
            </span>
            <span className={getAnswerBadgeClass(result.answerGenerationMethod)}>
              {getAnswerBadgeLabel(result.answerGenerationMethod)}
            </span>
          </div>
        </div>
        <div className="mt-3 grid gap-3">
          {result.sources.map((source, index) => (
            <SourceCitationCard
              index={index}
              key={`${source.document.id}-${source.chunkIndex ?? index}`}
              source={source}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function getAnswerBadgeLabel(method: RagPreviewResult["answerGenerationMethod"]) {
  if (method === "gemini") {
    return "Gemini answer";
  }

  if (method === "template-fallback") {
    return "Template fallback";
  }

  return "Grounded preview";
}

function getAnswerBadgeClass(method: RagPreviewResult["answerGenerationMethod"]) {
  const baseClass = "rounded-full px-2.5 py-1 text-xs font-medium";

  if (method === "gemini") {
    return `${baseClass} bg-emerald-100 text-emerald-900`;
  }

  if (method === "template-fallback") {
    return `${baseClass} bg-amber-100 text-amber-900`;
  }

  return `${baseClass} bg-[#DDEBE4] text-teal-900`;
}
