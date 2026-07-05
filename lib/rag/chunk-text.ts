export type TextChunk = {
  chunkIndex: number;
  content: string;
  tokenEstimate: number;
};

const MAX_CHUNK_CHARACTERS = 900;

export function chunkDocumentContent(content: string): TextChunk[] {
  const normalizedContent = content.replace(/\s+/g, " ").trim();

  if (!normalizedContent) {
    return [];
  }

  const sentences = normalizedContent
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    const nextChunk = currentChunk ? `${currentChunk} ${sentence}` : sentence;

    if (nextChunk.length <= MAX_CHUNK_CHARACTERS) {
      currentChunk = nextChunk;
      continue;
    }

    if (currentChunk) {
      chunks.push(currentChunk);
    }

    currentChunk =
      sentence.length > MAX_CHUNK_CHARACTERS
        ? sentence.slice(0, MAX_CHUNK_CHARACTERS)
        : sentence;
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks.map((chunk, index) => ({
    chunkIndex: index,
    content: chunk,
    tokenEstimate: estimateTokens(chunk),
  }));
}

function estimateTokens(content: string): number {
  const wordCount = content.split(/\s+/).filter(Boolean).length;

  return Math.max(1, Math.ceil(wordCount * 1.3));
}
