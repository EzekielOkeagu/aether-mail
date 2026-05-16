# Aether Mail — Architecture

## Overview
Three-layer architecture: Provider Adapters → AI Enrichment Pipeline → PWA UI.

## Provider layer
Gmail uses OAuth2 via NextAuth. Access token stored in JWT session.
All providers implement the EmailAdapter interface normalizing to EmailThread type.

## AI layer
Three agents run on every email ingest:
- SummaryAgent: 3-bullet thread summary via claude-haiku-4-5
- PriorityAgent: High/Medium/Low urgency score via claude-haiku-4-5
- DraftAgent: Tone-matched reply suggestions via claude-haiku-4-5
All agents run in parallel via Promise.all for minimum latency.

## Data layer
Gmail REST API is the source of truth.
No server-side database — stateless API routes proxy to Gmail.
Client state managed with React useState.

## UI layer
Next.js 14 App Router. Mobile-first responsive design.
Views: Inbox, Compose, Reply — all in single page component.

## Deployment
Vercel. Environment variables stored in Vercel dashboard.