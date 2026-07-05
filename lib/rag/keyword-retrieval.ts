import { sampleDocuments, type KnowledgeDocument } from "./sample-documents";

export type RetrievedSource = {
  document: KnowledgeDocument;
  score: number;
  matchedTerms: string[];
  excerpt: string;
  relevance: "High" | "Medium" | "Low";
};

export type RagPreviewResult = {
  question: string;
  sources: RetrievedSource[];
  answer: string;
  queryTerms: string[];
};

const MINIMUM_RELEVANCE_SCORE = 3;
const MAX_SOURCES = 3;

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
  "does",
  "for",
  "from",
  "has",
  "have",
  "how",
  "into",
  "is",
  "me",
  "need",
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
  "with",
]);

export function runKeywordRetrieval(
  question: string,
  documents: KnowledgeDocument[] = sampleDocuments,
): RagPreviewResult {
  const queryTerms = tokenize(question);

  if (queryTerms.length === 0) {
    return {
      question,
      sources: [],
      answer:
        "I could not find enough information in the knowledge base to answer that.",
      queryTerms: [],
    };
  }

  const sources = documents
    .map((document) => scoreDocument(document, queryTerms))
    .filter((source) => source.score >= MINIMUM_RELEVANCE_SCORE)
    .sort((first, second) => second.score - first.score)
    .slice(0, MAX_SOURCES);

  return {
    question,
    sources,
    answer:
      sources.length > 0
        ? buildGroundedAnswer(sources)
        : "I could not find enough information in the knowledge base to answer that.",
    queryTerms,
  };
}

export function tokenize(value: string): string[] {
  const terms = value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map(normalizeTerm)
    .filter((term) => term.length > 2 && !stopWords.has(term));

  return Array.from(new Set(terms));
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
  };
}

function normalizeTerm(term: string): string {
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

function buildGroundedAnswer(sources: RetrievedSource[]): string {
  const citedFacts = sources
    .map((source) => `${source.document.title}: ${source.excerpt}`)
    .join(" ");

  return `Based on the retrieved knowledge base sources, ${citedFacts}`;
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
