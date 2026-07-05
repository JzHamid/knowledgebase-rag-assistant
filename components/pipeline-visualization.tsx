type PipelineStatus = "empty" | "loading" | "answered" | "no-source" | "error";

type PipelineVisualizationProps = {
  status: PipelineStatus;
  sourceCount: number;
  queryTermCount: number;
};

const stages = [
  {
    id: "question",
    label: "Question",
  },
  {
    id: "retrieval",
    label: "Retrieve sources",
  },
  {
    id: "grounding",
    label: "Check grounding",
  },
  {
    id: "answer",
    label: "Grounded answer",
  },
] as const;

type StageId = (typeof stages)[number]["id"];
type StageState = "waiting" | "active" | "complete" | "blocked" | "error";

export function PipelineVisualization({
  status,
  sourceCount,
  queryTermCount,
}: PipelineVisualizationProps) {
  return (
    <section className="rounded-lg border border-[#D6C8B8] bg-[#FBF6EE] p-5 shadow-[0_18px_50px_rgba(53,42,31,0.08)]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
            RAG pipeline
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-zinc-950">
            Grounding flow
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            The assistant moves from question capture to retrieval, source
            coverage checks, and grounded answer presentation.
          </p>
        </div>
        <p className="w-fit rounded-full bg-[#F4EDE3] px-3 py-1 text-xs font-medium text-zinc-700 ring-1 ring-[#E2D6C5]">
          {queryTermCount} query terms / {sourceCount} sources
        </p>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-4">
        {stages.map((stage, index) => {
          const state = getStageState(stage.id, status);

          return (
            <div
              className={`relative rounded-lg border p-4 ${getStageClasses(state)}`}
              key={stage.id}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${getIndexClasses(state)}`}
                >
                  {index + 1}
                </span>
                <span className={`h-2.5 w-2.5 rounded-full ${getDotClasses(state)}`} />
              </div>
              <div className="mt-4">
                <p className="text-sm font-semibold">{stage.label}</p>
                <p className="mt-2 text-xs leading-5">
                  {getStageLabel(stage.id, status)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function getStageState(stage: StageId, status: PipelineStatus): StageState {
  if (status === "error") {
    return stage === "question" ? "error" : "waiting";
  }

  if (status === "empty") {
    return "waiting";
  }

  if (status === "loading") {
    return stage === "question" ? "complete" : "active";
  }

  if (status === "no-source") {
    if (stage === "answer") {
      return "blocked";
    }

    return stage === "question" || stage === "retrieval" ? "complete" : "blocked";
  }

  return "complete";
}

function getStageLabel(stage: StageId, status: PipelineStatus): string {
  if (status === "empty") {
    return "Waiting";
  }

  if (status === "loading") {
    return stage === "question" ? "Captured" : "Running";
  }

  if (status === "error") {
    return stage === "question" ? "Needs input" : "Paused";
  }

  if (status === "no-source") {
    return stage === "answer" ? "No grounded answer" : "Checked";
  }

  return "Complete";
}

function getStageClasses(state: StageState): string {
  switch (state) {
    case "active":
      return "border-teal-300 bg-[#DDEBE4] text-teal-950";
    case "blocked":
      return "border-amber-300 bg-[#FFF4D8] text-amber-950";
    case "complete":
      return "border-emerald-300 bg-emerald-50 text-emerald-950";
    case "error":
      return "border-rose-300 bg-rose-50 text-rose-950";
    default:
      return "border-[#D7D1E6] bg-[#F3F0F7] text-zinc-500";
  }
}

function getIndexClasses(state: StageState): string {
  switch (state) {
    case "active":
      return "bg-teal-800 text-white";
    case "blocked":
      return "bg-amber-500 text-amber-950";
    case "complete":
      return "bg-emerald-700 text-white";
    case "error":
      return "bg-rose-600 text-white";
    default:
      return "bg-[#E8E0D4] text-zinc-600";
  }
}

function getDotClasses(state: StageState): string {
  switch (state) {
    case "active":
      return "bg-teal-500";
    case "blocked":
      return "bg-amber-500";
    case "complete":
      return "bg-emerald-500";
    case "error":
      return "bg-rose-500";
    default:
      return "bg-stone-300";
  }
}
