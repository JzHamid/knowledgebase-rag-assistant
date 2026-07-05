-- KnowledgeBase RAG Assistant - Phase 2 persistence schema
-- Run this file in the Supabase SQL Editor for the portfolio demo.
--
-- Phase 2 intentionally stores documents and text chunks only.
-- Future Phase 3 work can add embedding columns, pgvector indexes, and semantic
-- match functions after an embedding provider/model is chosen.

create extension if not exists pgcrypto with schema extensions;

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
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

comment on table public.document_chunks is
  'Plaintext chunks generated from documents for Phase 2 keyword retrieval and future embedding work.';
comment on column public.document_chunks.token_estimate is
  'Approximate token count used for display/planning only. No embeddings are generated in Phase 2.';

create index if not exists documents_created_at_idx
  on public.documents (created_at desc);

create index if not exists document_chunks_document_id_idx
  on public.document_chunks (document_id);

create index if not exists document_chunks_created_at_idx
  on public.document_chunks (created_at desc);

alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

-- Public demo note:
-- This no-auth portfolio phase uses the anon role for read and insert access so
-- API routes can persist documents without a service role key. Tighten these
-- policies when authentication is added: require authenticated users, add an
-- owner column, and restrict rows by auth.uid().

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

grant select, insert on public.documents to anon;
grant select, insert on public.document_chunks to anon;
