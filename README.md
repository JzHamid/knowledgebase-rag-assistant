# KnowledgeBase RAG Assistant

A professional RAG knowledge workspace for asking questions against company or internal knowledge base documents. It stores documents in Supabase, chunks them for retrieval, embeds chunks with Gemini, retrieves relevant sources with pgvector, and returns grounded answers with citation cards.

## What RAG Means

RAG stands for retrieval-augmented generation. Instead of answering from a model's general knowledge, the app first retrieves relevant document chunks, checks whether the sources are reliable enough, and then creates an answer only from those sources.

For public deployments, answers are deterministic grounded previews by default. This avoids spending Gemini text-generation calls on every question while still showing the full RAG pipeline: storage, chunking, embeddings, semantic retrieval, no-source guardrails, and citations.

## Features

- Supabase-backed document storage
- Local sample-document fallback when Supabase is not configured
- Manual document creation with title, description, and content
- Plaintext chunking for inserted documents
- Gemini embeddings for semantic retrieval
- Optional OpenAI embedding fallback
- Supabase pgvector similarity search through `match_document_chunks`
- Keyword retrieval fallback when embeddings are unavailable or weak
- No-source guardrails for unsupported topics
- Deterministic grounded answers by default
- Source citation cards with document title, excerpt, chunk index, and similarity score when available
- Retrieval and answer-mode badges
- Optional Gemini text answer mode behind `ENABLE_GEMINI_ANSWERS=true`
- Tabbed workspace for Ask, Documents, Retrieval, and Sources

## Interface Layout

The app is organized as a multi-section workspace:

- `Ask`: question entry, suggested prompts, grounded answer, and citations.
- `Documents`: document library, manual document form, seeding state, and embedding progress.
- `Retrieval`: RAG pipeline visualization, semantic readiness, chunk status, and fallback explanation.
- `Sources`: latest retrieved evidence cards from the most recent supported answer.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- PostgreSQL
- pgvector
- Gemini embeddings
- Zod

## Environment Variables

Copy `.env.example` to `.env.local` for local development:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
OPENAI_API_KEY=
ENABLE_GEMINI_ANSWERS=false
```

Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are exposed to the browser. `GEMINI_API_KEY`, `OPENAI_API_KEY`, and `ENABLE_GEMINI_ANSWERS` are server-side only.

## Run Locally

Install dependencies:

```bash
npm install
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:3000`.

The app works without environment variables by using bundled local sample documents and keyword retrieval.

## Supabase Setup

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run `supabase/schema.sql`.
4. Copy `.env.example` to `.env.local`.
5. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
6. Add `GEMINI_API_KEY` to enable Gemini embeddings.
7. Restart the dev server.
8. Use `Seed sample documents` or add a manual document.
9. Click `Embed documents` to generate chunk embeddings.

The schema creates `documents`, `document_chunks`, an `embedding vector(1536)` column, and the `match_document_chunks` RPC. It also enables RLS and includes explicit anon grants for this no-auth public workspace. Tighten the policies when authentication and document ownership are added.

## Retrieval Behavior

The app prefers semantic vector search when Supabase is configured and chunks are embedded. Gemini uses `gemini-embedding-2` with 1536 dimensions. OpenAI `text-embedding-3-small` is available as an optional embedding fallback.

If semantic search is not ready, the app uses keyword fallback. Keyword fallback ignores generic terms and prioritizes domain terms such as onboarding, refunds, escalation, handoff, reporting, and follow-up.

If retrieved sources are weak or off-topic, the app refuses to answer:

```text
I could not find enough information in the knowledge base to answer that.
```

## Answer Generation

Default answer mode is `Grounded preview`. It is deterministic and assembled from retrieved source chunks only.

Gemini text answer generation is optional:

```bash
ENABLE_GEMINI_ANSWERS=true
GEMINI_API_KEY=your_key
```

When enabled, Gemini receives only the retrieved source chunks. If Gemini fails, returns empty text, or returns malformed prompt artifacts, the app falls back to the deterministic grounded preview.

## Test Prompts

Supported prompts should return an answer with source citations:

- What is the refund policy?
- What needs to happen during client onboarding?
- How do we onboard a new client?
- What is the refund policy for billing errors?
- How do we escalate an urgent support issue?
- What should happen during project handoff?
- How should we follow up with a client?

Unsupported prompts should show the no-source refusal and should not display unrelated citation cards:

- What is our vacation policy?
- What is the company lunch policy?
- How many paid leaves do employees get?

## Deploy On Vercel

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Add these environment variables in Vercel Project Settings:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
OPENAI_API_KEY=
ENABLE_GEMINI_ANSWERS=false
```

4. Keep `ENABLE_GEMINI_ANSWERS=false` for the public deployment unless you intentionally want Gemini text generation.
5. Run `supabase/schema.sql` in the Supabase SQL Editor for the production Supabase project.
6. Deploy.
7. Open the deployed app, seed demo documents, embed documents, and test supported plus unsupported prompts.

Vercel supports Git-based deployments and project-level environment variables. See the Vercel deployment docs: https://vercel.com/docs/deployments and environment variable docs: https://vercel.com/docs/environment-variables.

## Verification

Run before deploying:

```bash
npm run lint
npm run build
```

Also verify:

- `.env.local` is not committed.
- `ENABLE_GEMINI_ANSWERS=false` for the public deployment.
- Supabase SQL has been run in the target project.
- Demo documents have been seeded or manual documents have been added.
- Chunks have been embedded before testing semantic vector search.

## Future Improvements

- Authentication
- File and PDF uploads
- Streaming answers
- Role-based document access
- User-facing controls for optional Gemini answer generation
- Document ownership and audit history
