import { getGeminiAnswerEnv } from "@/lib/env";
import { buildGroundedAnswer, type RetrievedSource } from "./keyword-retrieval";

export type AnswerGenerationMethod =
  | "gemini"
  | "grounded-preview"
  | "template-fallback";

export type GroundedAnswerResult = {
  answer: string;
  method: AnswerGenerationMethod;
};

const GEMINI_ANSWER_MODEL = "gemini-3.5-flash";
const NO_SOURCE_RESPONSE =
  "I could not find enough information in the knowledge base to answer that.";
const SYSTEM_INSTRUCTION =
  "You are an internal knowledge base assistant. Answer only from the provided sources. If the sources do not contain enough information, say you could not find enough information. Return only the final answer text. Do not include prompt labels, markdown artifacts, or instructions.";

type GeminiInteractionResponse = {
  output_text?: string;
  steps?: Array<{
    content?:
      | string
      | Array<{
          type?: string;
          text?: string;
        }>;
  }>;
};

export async function generateGroundedAnswer({
  question,
  sources,
}: {
  question: string;
  sources: RetrievedSource[];
}): Promise<GroundedAnswerResult> {
  const fallbackAnswer = buildGroundedAnswer(sources);

  if (sources.length === 0) {
    return {
      answer: NO_SOURCE_RESPONSE,
      method: "grounded-preview",
    };
  }

  const geminiEnv = getGeminiAnswerEnv();

  if (!geminiEnv.isConfigured) {
    return {
      answer: fallbackAnswer,
      method: "grounded-preview",
    };
  }

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiEnv.apiKey,
        },
        body: JSON.stringify({
          model: GEMINI_ANSWER_MODEL,
          store: false,
          system_instruction: SYSTEM_INSTRUCTION,
          input: buildGroundedPrompt(question, sources),
          generation_config: {
            temperature: 0.2,
            max_output_tokens: 320,
            thinking_level: "low",
          },
        }),
      },
    );

    if (!response.ok) {
      return {
        answer: fallbackAnswer,
        method: "template-fallback",
      };
    }

    const payload = (await response.json()) as GeminiInteractionResponse;
    const answer = sanitizeGeminiAnswer(extractGeminiText(payload));

    if (isMalformedGeminiAnswer(answer)) {
      return {
        answer: fallbackAnswer,
        method: "template-fallback",
      };
    }

    return {
      answer: trimToWords(answer, 180),
      method: "gemini",
    };
  } catch {
    return {
      answer: fallbackAnswer,
      method: "template-fallback",
    };
  }
}

function buildGroundedPrompt(question: string, sources: RetrievedSource[]): string {
  const sourceBlocks = sources
    .slice(0, 5)
    .map((source, index) => {
      const chunkLabel =
        typeof source.chunkIndex === "number" ? `, chunk ${source.chunkIndex}` : "";

      return [
        `Source ${index + 1}: ${source.document.title}${chunkLabel}`,
        `Excerpt: ${source.excerpt}`,
      ].join("\n");
    })
    .join("\n\n");

  return [
    `Question: ${question}`,
    "",
    "Retrieved sources:",
    sourceBlocks,
    "",
    "Answer requirements:",
    "- Use only the retrieved source excerpts above.",
    "- Keep the answer concise, around 120 to 180 words maximum.",
    "- Write 2 to 4 concise bullet points when the sources support more than one point.",
    "- Use one short paragraph only if the sources support a single point.",
    "- Mention uncertainty if the sources only partially answer the question.",
    "- Do not invent policies, dates, amounts, tools, or steps.",
    "- Do not paste entire source chunks.",
    "- Return only the final answer text.",
  ].join("\n");
}

function extractGeminiText(payload: GeminiInteractionResponse): string {
  if (payload.output_text) {
    return payload.output_text;
  }

  const textParts =
    payload.steps?.flatMap((step) => {
      if (typeof step.content === "string") {
        return [step.content];
      }

      return (
        step.content
          ?.filter((content) => content.type === "text" || content.text)
          .map((content) => content.text ?? "") ?? []
      );
    }) ?? [];

  return textParts.filter(Boolean).join("\n");
}

function trimToWords(value: string, maxWords: number): string {
  const words = value.split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return value;
  }

  return `${words.slice(0, maxWords).join(" ")}...`;
}

function sanitizeGeminiAnswer(value: string): string {
  const lines = value
    .replace(/\r/g, "")
    .replace(/\*\*/g, "")
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^(final answer|answer)\s*:\s*/i, "")
        .replace(/^\*\s+/, "- ")
        .replace(/^\u2022\s+/, "- "),
    )
    .filter(Boolean);

  return trimToWords(lines.join("\n"), 180);
}

function isMalformedGeminiAnswer(value: string): boolean {
  const normalized = value.toLowerCase();
  const wordCount = value.split(/\s+/).filter(Boolean).length;
  const isExplicitNoSource =
    normalized.includes("could not find enough information") ||
    normalized.includes("do not contain enough information");

  if (!value || (wordCount < 12 && !isExplicitNoSource)) {
    return true;
  }

  return [
    /provide\s*\(/i,
    /using bullets/i,
    /answer requirements/i,
    /retrieved sources/i,
    /question:/i,
    /source\s+\d+\s*:/i,
    /system instruction/i,
    /prompt labels/i,
    /markdown artifacts/i,
    /:\s*\*\s*\*/i,
  ].some((pattern) => pattern.test(value));
}
