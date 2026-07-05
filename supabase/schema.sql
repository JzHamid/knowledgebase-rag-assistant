-- KnowledgeBase RAG Assistant - Phase 3 persistence and semantic search schema
-- Run this file in the Supabase SQL Editor for the portfolio demo.
--
-- Phase 3 adds optional semantic retrieval with pgvector embeddings.
-- The app still falls back to keyword retrieval when embeddings are not
-- configured or chunks have not been embedded.
--
-- Embedding dimension:
-- - Gemini is preferred in the app with gemini-embedding-2.
-- - OpenAI fallback uses text-embedding-3-small.
-- - Both are configured in app code to produce 1536-dimensional vectors.
-- If you change models or dimensions later, update the embedding column,
-- match_document_chunks(query_embedding), and lib/embeddings.ts together.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  source_type text not null default 'manual',
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.documents is
  'Phase 2 source documents for the KnowledgeBase RAG Assistant portfolio demo.';
comment on column public.documents.source_type is
  'Simple source label for Phase 2. Expected values include manual and demo_seed.';
comment on column public.documents.content is
  'Original plaintext document body. File uploads and PDF parsing are intentionally out of scope for Phase 2.';

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  token_estimate integer,
  embedding extensions.vector(1536),
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

comment on table public.document_chunks is
  'Plaintext chunks generated from documents for keyword retrieval and optional Phase 3 semantic search.';
comment on column public.document_chunks.token_estimate is
  'Approximate token count used for display/planning only.';
comment on column public.document_chunks.embedding is
  'Optional 1536-dimensional embedding for Phase 3 semantic retrieval. Generated server-side from Gemini gemini-embedding-2 or OpenAI text-embedding-3-small.';

alter table public.document_chunks
  add column if not exists embedding extensions.vector(1536);

comment on column public.document_chunks.token_estimate is
  'Approximate token count used for display/planning only.';

create index if not exists documents_created_at_idx
  on public.documents (created_at desc);

create index if not exists document_chunks_document_id_idx
  on public.document_chunks (document_id);

create index if not exists document_chunks_created_at_idx
  on public.document_chunks (created_at desc);

create index if not exists document_chunks_embedding_hnsw_idx
  on public.document_chunks
  using hnsw (embedding extensions.vector_cosine_ops)
  where embedding is not null;

alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

-- Public demo note:
-- This no-auth portfolio phase uses the anon role for read and insert access so
-- API routes can persist documents and embeddings without a service role key.
-- Tighten these policies when authentication is added: require authenticated
-- users, add an owner column, and restrict rows by auth.uid().

drop policy if exists "Public demo can read documents" on public.documents;
create policy "Public demo can read documents"
  on public.documents
  for select
  to anon
  using (true);

drop policy if exists "Public demo can insert documents" on public.documents;
create policy "Public demo can insert documents"
  on public.documents
  for insert
  to anon
  with check (
    source_type in ('manual', 'demo_seed')
    and char_length(title) between 2 and 120
    and char_length(content) between 20 and 20000
  );

drop policy if exists "Public demo can read chunks" on public.document_chunks;
create policy "Public demo can read chunks"
  on public.document_chunks
  for select
  to anon
  using (true);

drop policy if exists "Public demo can insert chunks" on public.document_chunks;
create policy "Public demo can insert chunks"
  on public.document_chunks
  for insert
  to anon
  with check (
    chunk_index >= 0
    and char_length(content) between 1 and 1200
  );

drop policy if exists "Public demo can update chunk embeddings" on public.document_chunks;
create policy "Public demo can update chunk embeddings"
  on public.document_chunks
  for update
  to anon
  using (true)
  with check (
    chunk_index >= 0
    and char_length(content) between 1 and 1200
  );

grant select, insert on public.documents to anon;
grant select, insert, update on public.document_chunks to anon;

create or replace function public.match_document_chunks (
  query_embedding extensions.vector(1536),
  match_threshold float default 0.2,
  match_count int default 5
)
returns table (
  chunk_id uuid,
  document_id uuid,
  document_title text,
  document_description text,
  chunk_index integer,
  content text,
  similarity float
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    document_chunks.id as chunk_id,
    documents.id as document_id,
    documents.title as document_title,
    documents.description as document_description,
    document_chunks.chunk_index,
    document_chunks.content,
    1 - (document_chunks.embedding <=> query_embedding) as similarity
  from public.document_chunks
  join public.documents
    on documents.id = document_chunks.document_id
  where document_chunks.embedding is not null
    and 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  order by document_chunks.embedding <=> query_embedding
  limit match_count;
$$;

comment on function public.match_document_chunks(extensions.vector, float, int) is
  'Phase 3 semantic retrieval RPC. Compares a 1536-dimensional query embedding against embedded document chunks using cosine similarity.';

grant execute on function public.match_document_chunks(extensions.vector, float, int) to anon;
