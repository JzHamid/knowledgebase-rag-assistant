# KnowledgeBase RAG Assistant

A portfolio-ready Next.js RAG assistant for asking questions against company or internal knowledge base documents.

## Current Phase

Phase 2 adds Supabase persistence for documents and text chunks while keeping the Phase 1 local fallback.

Implemented now:

- Local sample documents and keyword retrieval
- Supabase-backed document persistence when configured
- Manual document creation with title, description, and content
- Automatic plaintext chunk creation
- Source citation cards and grounded answer preview
- Data source badge for Local sample mode vs Supabase mode
- Optional demo-document seeding endpoint

Not implemented yet:

- pgvector semantic search
- Embeddings
- Gemini/OpenAI answer generation
- Authentication
- File upload or PDF parsing

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- PostgreSQL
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
```

6. Restart the dev server.

When Supabase is configured, the app loads documents from Supabase instead of local samples. If the Supabase document table is empty, use the “Seed demo documents” button to insert the five sample knowledge base documents.

## Database Notes

`supabase/schema.sql` creates:

- `documents`
- `document_chunks`

The schema enables RLS and allows anon read/insert access for this no-auth public portfolio demo. This is intentional for Phase 2 so the app can persist documents without a service role key. Tighten the policies when authentication is added by requiring authenticated users and restricting rows by owner.

Phase 3 should add embeddings, pgvector columns/indexes, and semantic retrieval after the embedding model is chosen.

## API Routes

- `GET /api/documents`: returns Supabase documents and chunks when configured, otherwise local sample documents.
- `POST /api/documents`: validates and inserts a manual document, then stores generated chunks.
- `POST /api/seed`: seeds the five sample documents into Supabase and skips duplicates by title.

## Verification

Run:

```bash
npm run lint
npm run build
```
