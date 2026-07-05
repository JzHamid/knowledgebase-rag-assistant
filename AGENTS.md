# KnowledgeBase RAG Assistant - Agent Instructions

This is a portfolio project for Jazhem Hamid.

## Goal
Build a portfolio-ready RAG app that answers questions from company/internal documents and shows source references.

## Tech Stack
- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- PostgreSQL
- pgvector
- Server-side AI/embedding calls later

## Build Rules
- Work in phases.
- Do not overbuild.
- Do not expose secrets.
- Use .env.example for API keys.
- Keep API keys server-side only.
- Add loading, empty, error, and source states.
- Answers must be grounded in retrieved sources.
- If no source is relevant, the assistant should say it could not find enough information.
- Run npm run build and npm run lint after changes.