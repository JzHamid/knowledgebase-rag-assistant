# KnowledgeBase RAG Assistant

A portfolio-ready Next.js RAG assistant for asking questions against company or internal knowledge base documents.

## Current Phase

Phase 3 adds optional semantic retrieval with embeddings and Supabase pgvector while preserving the Phase 2 keyword fallback.

Implemented now:

- Local sample documents and keyword retrieval fallback
- Supabase-backed document and chunk persistence
- Manual document creation with title, description, and content
- Demo document seeding
- Server-side embedding generation for document chunks
- Supabase pgvector similarity search through `match_document_chunks`
- Deterministic grounded answers by default
- Optional server-side Gemini answer generation after retrieval
- Retrieval badges for Local sample, Supabase, Keyword fallback, and Semantic search ready
- Answer badges for Grounded preview, Gemini answer, and Template fallback
- Source cards with retrieval method, similarity score, document title, excerpt, and chunk index

Not implemented yet:

- Authentication
- File upload or PDF parsing

## Retrieval Model

The app prefers Gemini embeddings when `GEMINI_API_KEY` is configured.

- Preferred provider: Gemini
- Preferred model: `gemini-embedding-2`
- Optional fallback provider: OpenAI
- Optional fallback model: `text-embedding-3-small`
- Vector dimension: `1536`

Gemini embeddings are configured with `output_dimensionality: 1536`. OpenAI `text-embedding-3-small` also uses 1536 dimensions. The database column, query embedding, and RPC function all use the same dimension.

If no AI provider key is configured, the app continues using keyword retrieval.

## Answer Generation

The public demo uses deterministic grounded answers by default. The answer is assembled from the retrieved source chunks, kept concise, and shown with citation cards. This avoids spending Gemini text-generation calls on every portfolio demo question while still showcasing semantic RAG through embeddings and pgvector retrieval.

Optional Gemini answer generation can be enabled with `ENABLE_GEMINI_ANSWERS=true` and `GEMINI_API_KEY`. When enabled, the chat API uses Gemini after retrieval to synthesize a grounded answer from the retrieved chunks only. The prompt tells Gemini:

> You are an internal knowledge base assistant. Answer only from the provided sources. If the sources do not contain enough information, say you could not find enough information. Return only the final answer text. Do not include prompt labels, markdown artifacts, or instructions.

The app still applies no-source guardrails before answer generation. Unsupported questions are refused instead of being sent as a broad open-ended prompt. If Gemini answer mode is disabled, missing, fails, returns empty text, or returns malformed prompt artifacts, the app uses the deterministic grounded preview.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- PostgreSQL
- pgvector
- Zod

## Local Development

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

The app works without environment variables by using bundled local sample documents.

## Supabase Setup

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run the SQL in `supabase/schema.sql`.
4. Copy `.env.example` to `.env.local`.
5. Add your project values:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
OPENAI_API_KEY=
ENABLE_GEMINI_ANSWERS=false
```

6. Restart the dev server.

Only one AI provider key is required for semantic search. If both are present, Gemini is used for embeddings. Gemini text answer generation is off by default and only runs when `ENABLE_GEMINI_ANSWERS=true` and `GEMINI_API_KEY` is present.

## Semantic Search Setup

After Supabase and an embedding provider key are configured:

1. Start the app.
2. Seed demo documents or add manual documents.
3. Click `Embed documents`.
4. Wait for the embedded chunk count to reach the total chunk count.
5. Ask a question.

When semantic search is ready, source cards show `Semantic vector search` and a similarity score. If embeddings are missing, the app falls back to keyword retrieval.

Accepted answers show `Grounded preview` by default. If optional Gemini answer mode is enabled and succeeds, accepted answers show `Gemini answer`. If optional Gemini answer mode is enabled but fails or returns malformed text, accepted answers show `Template fallback`.

## Retrieval Guardrails

The app refuses to answer when retrieved chunks do not cover the specific topic in the question. Semantic search uses a minimum similarity threshold plus source coverage checks. Keyword fallback ignores broad generic words such as policy, process, client, project, workflow, support, summary, document, and information.

Supported test questions:

- What is the refund policy?
- What needs to happen during client onboarding?
- How do we onboard a new client?
- What is the refund policy for billing errors?
- How do we escalate an urgent support issue?
- What should happen during project handoff?
- How should we follow up with a client?

Unsupported test questions:

- What is our vacation policy?
- What is the company lunch policy?
- How many paid leaves do employees get?

Unsupported questions should show `No reliable source found` and should not display unrelated source cards.

## Database Notes

`supabase/schema.sql` creates or updates:

- `documents`
- `document_chunks`
- `document_chunks.embedding extensions.vector(1536)`
- `match_document_chunks(query_embedding extensions.vector(1536), match_threshold, match_count)`

The schema enables RLS and allows anon read/insert/update access for this no-auth public portfolio demo. This is intentional for Phase 3 so the app can persist documents and embeddings without a service role key. Tighten the policies when authentication is added by requiring authenticated users and restricting rows by owner.

## API Routes

- `GET /api/documents`: returns Supabase documents and chunks when configured, otherwise local sample documents.
- `POST /api/documents`: validates and inserts a manual document, then stores generated chunks.
- `POST /api/seed`: seeds the five sample documents into Supabase and skips duplicates by title.
- `GET /api/embeddings`: returns provider and embedded chunk status.
- `POST /api/embeddings`: embeds chunks missing embeddings and saves vectors server-side.
- `POST /api/chat`: uses semantic retrieval when ready, otherwise keyword fallback; then returns a deterministic grounded preview by default or optional Gemini answer generation when enabled.

## Verification

Run:

```bash
npm run lint
npm run build
```
