import { sampleDocuments, type KnowledgeDocument } from "./sample-documents";

export type RetrievedSource = {
  document: KnowledgeDocument;
  score: number;
  matchedTerms: string[];
  excerpt: string;
  relevance: "High" | "Medium" | "Low";
  retrievalMethod: "keyword" | "semantic";
  similarity?: number;
  chunkIndex?: number;
};

export type SourceCoverage = {
  queryTerms: string[];
  matchedTerms: string[];
  missingTerms: string[];
  questionTopics: string[];
  matchedTopics: string[];
  coverageScore: number;
  hasReliableCoverage: boolean;
};

export type RagPreviewResult = {
  question: string;
  sources: RetrievedSource[];
  answer: string;
  queryTerms: string[];
  retrievalMethod: "keyword" | "semantic";
  answerGenerationMethod?: "gemini" | "grounded-preview" | "template-fallback";
  coverageScore?: number;
  noSourceReason?: string;
};

const NO_SOURCE_RESPONSE =
  "I could not find enough information in the knowledge base to answer that.";
const MINIMUM_RELEVANCE_SCORE = 3;
const MAX_SOURCES = 3;
const MAX_ANSWER_WORDS = 180;
const MINIMUM_KEYWORD_COVERAGE = 0.5;
const STRONG_SEMANTIC_SIMILARITY = 0.68;

const topicAliases = [
  {
    id: "onboarding",
    label: "onboarding",
    aliases: [
      "onboarding",
      "onboard",
      "new client",
      "client setup",
      "client set up",
      "kickoff",
      "intake",
    ],
  },
  {
    id: "refund-billing",
    label: "refunds",
    aliases: [
      "refund",
      "billing",
      "payment",
      "charge",
      "invoice",
      "dispute",
      "credit",
    ],
  },
  {
    id: "support-escalation",
    label: "support escalation",
    aliases: [
      "escalation",
      "escalate",
      "urgent",
      "blocked",
      "issue",
      "support",
      "severity",
      "incident",
    ],
  },
  {
    id: "project-handoff",
    label: "handoff",
    aliases: [
      "handoff",
      "hand off",
      "transition",
      "delivery",
      "scope",
      "project turnover",
      "acceptance",
    ],
  },
  {
    id: "weekly-reporting",
    label: "reporting",
    aliases: [
      "reporting",
      "weekly update",
      "weekly report",
      "kpi",
      "status report",
      "metrics",
      "blockers",
    ],
  },
  {
    id: "client-follow-up",
    label: "follow-up",
    aliases: [
      "follow-up",
      "follow up",
      "followup",
      "client response",
      "reminder",
      "follow",
    ],
  },
] as const;

const stopWords = new Set([
  "about",
  "after",
  "again",
  "also",
  "and",
  "are",
  "can",
  "could",
  "did",
  "do",
  "does",
  "during",
  "for",
  "from",
  "get",
  "has",
  "have",
  "happen",
  "happens",
  "happening",
  "how",
  "information",
  "into",
  "is",
  "make",
  "me",
  "need",
  "needs",
  "new",
  "our",
  "please",
  "should",
  "show",
  "tell",
  "that",
  "the",
  "their",
  "there",
  "this",
  "to",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "would",
  "with",
  "company",
  "client",
  "document",
  "documents",
  "policy",
  "process",
  "project",
  "summary",
  "support",
  "workflow",
]);

const normalizedStopWords = new Set(["dur", "happen", "need"]);

export function runKeywordRetrieval(
  question: string,
  documents: KnowledgeDocument[] = sampleDocuments,
): RagPreviewResult {
  const queryTerms = tokenize(question);

  if (queryTerms.length === 0) {
    return {
      question,
      sources: [],
      answer: NO_SOURCE_RESPONSE,
      queryTerms: [],
      retrievalMethod: "keyword",
      answerGenerationMethod: "grounded-preview",
      coverageScore: 0,
      noSourceReason: "No supported knowledge base topic was found.",
    };
  }

  const sources = documents
    .map((document) => scoreDocument(document, queryTerms))
    .filter((source) => source.score >= MINIMUM_RELEVANCE_SCORE)
    .sort((first, second) => second.score - first.score)
    .slice(0, MAX_SOURCES);

  const coverage = evaluateSourceCoverage(question, sources);

  if (!coverage.hasReliableCoverage) {
    return {
      question,
      sources: [],
      answer: NO_SOURCE_RESPONSE,
      queryTerms,
      retrievalMethod: "keyword",
      answerGenerationMethod: "grounded-preview",
      coverageScore: coverage.coverageScore,
      noSourceReason: createNoSourceReason(),
    };
  }

  return {
    question,
    sources,
    answer: sources.length > 0 ? buildGroundedAnswer(sources) : NO_SOURCE_RESPONSE,
    queryTerms,
    retrievalMethod: "keyword",
    answerGenerationMethod: "grounded-preview",
    coverageScore: coverage.coverageScore,
  };
}

export function evaluateSourceCoverage(
  question: string,
  sources: RetrievedSource[],
): SourceCoverage {
  const queryTerms = tokenize(question);
  const questionTopics = findKnownTopics(question);
  const sourceText = sources
    .map((source) =>
      [
        source.document.title,
        source.document.summary,
        source.document.description ?? "",
        source.excerpt,
      ].join(" "),
    )
    .join(" ");
  const sourceTopics = findKnownTopics(sourceText);
  const matchedTopics = questionTopics.filter((topic) =>
    sourceTopics.includes(topic),
  );
  const topSimilarity = Math.max(
    ...sources.map((source) => source.similarity ?? 0),
    0,
  );

  if (queryTerms.length === 0 || sources.length === 0) {
    return {
      queryTerms,
      matchedTerms: [],
      missingTerms: queryTerms,
      questionTopics,
      matchedTopics: [],
      coverageScore: 0,
      hasReliableCoverage: matchedTopics.length > 0,
    };
  }

  const sourceTerms = new Set(tokenize(sourceText));
  const matchedTerms = queryTerms.filter((term) => sourceTerms.has(term));
  const missingTerms = queryTerms.filter((term) => !sourceTerms.has(term));
  const coverageScore = matchedTerms.length / queryTerms.length;
  const hasKnownTopicMatch =
    questionTopics.length > 0 && matchedTopics.length > 0;
  const hasStrongSemanticMatch = topSimilarity >= STRONG_SEMANTIC_SIMILARITY;
  const hasKeywordCoverage = hasReliableKeywordCoverage(
    queryTerms.length,
    matchedTerms.length,
  );

  return {
    queryTerms,
    matchedTerms,
    missingTerms,
    questionTopics,
    matchedTopics,
    coverageScore,
    hasReliableCoverage:
      hasKnownTopicMatch || hasStrongSemanticMatch || hasKeywordCoverage,
  };
}

export function buildGroundedAnswer(sources: RetrievedSource[]): string {
  if (sources.length === 0) {
    return NO_SOURCE_RESPONSE;
  }

  const topSources = sources.slice(0, 3);
  const sourceSentences = topSources.map((source) =>
    extractAnswerSentences(source.excerpt),
  );

  if (topSources.length === 1) {
    const paragraph = sourceSentences[0]
      .slice(0, 3)
      .map((sentence) => cleanAnswerSentence(sentence))
      .filter(Boolean)
      .join(" ");

    return paragraph ? trimToWords(paragraph, MAX_ANSWER_WORDS) : NO_SOURCE_RESPONSE;
  }

  const findings = topSources
    .map((source, index) => {
      const sentences = sourceSentences[index]
        .slice(0, 2)
        .map((sentence) => cleanAnswerSentence(sentence))
        .filter(Boolean);

      if (sentences.length === 0) {
        return null;
      }

      return `${source.document.title}: ${sentences.join(" ")}`;
    })
    .filter((sentence): sentence is string => Boolean(sentence))
    .filter((sentence, index, sentences) => sentences.indexOf(sentence) === index)
    .slice(0, 4);

  if (findings.length === 0) {
    return NO_SOURCE_RESPONSE;
  }

  return trimToWords(
    findings.map((finding) => `- ${finding}`).join("\n"),
    MAX_ANSWER_WORDS,
  );
}

export function tokenize(value: string): string[] {
  const rawTerms = value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const terms = rawTerms
    .filter((term) => !stopWords.has(term))
    .map(normalizeTerm)
    .filter(
      (term) =>
        term.length > 2 &&
        !stopWords.has(term) &&
        !normalizedStopWords.has(term),
    );

  return Array.from(new Set(terms));
}

export function findKnownTopics(value: string): string[] {
  const normalizedValue = normalizePhrase(value);

  return topicAliases
    .filter((topic) =>
      topic.aliases.some((alias) => normalizedValue.includes(normalizePhrase(alias))),
    )
    .map((topic) => topic.id);
}

function scoreDocument(
  document: KnowledgeDocument,
  queryTerms: string[],
): RetrievedSource {
  const titleTerms = new Set(tokenize(document.title));
  const summaryTerms = new Set(tokenize(document.summary));
  const keywordTerms = new Set(tokenize(document.keywords.join(" ")));
  const contentTerms = tokenize(document.content);
  const contentCounts = countTerms(contentTerms);

  const matchedTerms = queryTerms.filter((term) => {
    return (
      titleTerms.has(term) ||
      summaryTerms.has(term) ||
      keywordTerms.has(term) ||
      contentCounts.has(term)
    );
  });

  const score = matchedTerms.reduce((total, term) => {
    const titleScore = titleTerms.has(term) ? 4 : 0;
    const keywordScore = keywordTerms.has(term) ? 5 : 0;
    const summaryScore = summaryTerms.has(term) ? 2 : 0;
    const contentScore = Math.min(contentCounts.get(term) ?? 0, 4);

    return total + titleScore + keywordScore + summaryScore + contentScore;
  }, 0);

  return {
    document,
    score,
    matchedTerms,
    excerpt: findBestExcerpt(document.content, matchedTerms),
    relevance: getRelevance(score),
    retrievalMethod: "keyword",
  };
}

function normalizeTerm(term: string): string {
  if (term.startsWith("bill")) {
    return "bill";
  }

  if (term.startsWith("escalat")) {
    return "escalat";
  }

  if (term.startsWith("follow")) {
    return "follow";
  }

  if (term.startsWith("invoic")) {
    return "invoice";
  }

  if (term.startsWith("handoff")) {
    return "handoff";
  }

  if (term.startsWith("onboard")) {
    return "onboard";
  }

  if (term.startsWith("refund")) {
    return "refund";
  }

  if (term.startsWith("report")) {
    return "report";
  }

  if (term.startsWith("setup")) {
    return "setup";
  }

  if (term.endsWith("ies") && term.length > 4) {
    return `${term.slice(0, -3)}y`;
  }

  if (term.endsWith("ing") && term.length > 5) {
    return term.slice(0, -3);
  }

  if (term.endsWith("ed") && term.length > 4) {
    return term.slice(0, -2);
  }

  if (term.endsWith("s") && !term.endsWith("ss") && term.length > 3) {
    return term.slice(0, -1);
  }

  return term;
}

function countTerms(terms: string[]): Map<string, number> {
  return terms.reduce((counts, term) => {
    counts.set(term, (counts.get(term) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());
}

function findBestExcerpt(content: string, matchedTerms: string[]): string {
  if (matchedTerms.length === 0) {
    return content.split(".")[0].trim();
  }

  const sentences = content
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const bestSentence = sentences
    .map((sentence) => {
      const sentenceTerms = new Set(tokenize(sentence));
      const matches = matchedTerms.filter((term) => sentenceTerms.has(term));

      return {
        sentence,
        score: matches.length,
      };
    })
    .sort((first, second) => second.score - first.score)[0];

  return bestSentence?.sentence ?? sentences[0] ?? content;
}

function getRelevance(score: number): RetrievedSource["relevance"] {
  if (score >= 12) {
    return "High";
  }

  if (score >= 7) {
    return "Medium";
  }

  return "Low";
}

function hasReliableKeywordCoverage(
  totalTerms: number,
  matchedTerms: number,
): boolean {
  if (totalTerms === 0) {
    return false;
  }

  if (totalTerms <= 2) {
    return matchedTerms >= 1;
  }

  return matchedTerms / totalTerms >= MINIMUM_KEYWORD_COVERAGE;
}

function createNoSourceReason(): string {
  return "No reliable source covered the requested topic.";
}

function trimToWords(value: string, maxWords: number): string {
  const words = value.split(/\s+/).filter(Boolean);

  if (words.length <= maxWords) {
    return value;
  }

  return `${words.slice(0, maxWords).join(" ")}...`;
}

function extractAnswerSentences(value: string): string[] {
  const normalized = value
    .replace(/\s+/g, " ")
    .replace(/^[-*]\s+/g, "")
    .trim();

  if (!normalized) {
    return [];
  }

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 20);

  return sentences.length > 0 ? sentences : [normalized];
}

function cleanAnswerSentence(value: string): string {
  return trimToWords(
    value
      .replace(/\s+/g, " ")
      .replace(/^based on the retrieved (knowledge base )?sources?,?\s*/i, "")
      .trim(),
    42,
  );
}

function normalizePhrase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
