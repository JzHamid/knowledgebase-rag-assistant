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
    label: "Keyword retrieval",
  },
  {
    id: "grounding",
    label: "Source grounding",
  },
  {
    id: "answer",
    label: "Answer preview",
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
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-700">
            RAG pipeline
          </p>
          <h2 className="mt-1 text-lg font-semibold text-zinc-950">
            Retrieval state
          </h2>
        </div>
        <p className="text-sm text-zinc-500">
          {queryTermCount} query terms · {sourceCount} sources
        </p>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        {stages.map((stage) => {
          const state = getStageState(stage.id, status);

          return (
            <div
              className={`rounded-md border p-3 ${getStageClasses(state)}`}
              key={stage.id}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${getDotClasses(state)}`}
                />
                <p className="text-sm font-semibold">{stage.label}</p>
              </div>
              <p className="mt-2 text-xs">{getStageLabel(stage.id, status)}</p>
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
      return "border-teal-300 bg-teal-50 text-teal-950";
    case "blocked":
      return "border-amber-300 bg-amber-50 text-amber-950";
    case "complete":
      return "border-emerald-300 bg-emerald-50 text-emerald-950";
    case "error":
      return "border-rose-300 bg-rose-50 text-rose-950";
    default:
      return "border-stone-200 bg-stone-50 text-zinc-500";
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
