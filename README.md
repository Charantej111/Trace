# Trace

**A focused customer review collection, cleaning, exploration, and export platform.**

Trace helps researchers gather customer reviews from multiple sources, import existing datasets, normalize and deduplicate records, optionally run grounded analysis, and export clean, traceable research files.

---

## Core Pipeline

```text
Create Project
  → Add Source Links / Source Discovery (manual approval)
  → Collect Reviews (Google Play, App Store) OR Import Files (CSV, XLSX, JSON)
  → Normalize to Canonical Review Schema + PII Redaction
  → SHA-256 Duplicate Detection (flagged, never silently deleted)
  → Review Explorer (search, filter, sort, inspect, multi-select)
  → Optional Analysis (built-in local analyzer — no API key required)
  → Export Center (CSV, binary XLSX, JSON, Markdown, printable PDF)
```

---

## What Works Out of the Box

- **Research Projects** — Create, edit, archive, and delete projects (`Project Name`, `Business / Product Name`, optional `Website` & `Description`).
- **Sources & Discovery** — Add single or multiple review URLs, validate syntax, detect platforms, and generate candidate lookup links requiring manual approval.
- **Automated Collection (Supported Public Feeds)**
  - **Google Play Store** (`google-play-scraper` via `/api/reviews/fetch`, up to 100 recent public reviews per run).
  - **Apple App Store** (public iTunes RSS customer reviews feed via `/api/reviews/fetch`, storefront-limited).
  - **Google Maps / Trustpilot** — flagged as `authorization_required` (official owner APIs required; no unauthorized scraping).
  - **Amazon / Generic Web** — flagged as `unsupported` (manual file import only).
- **8-Step Import Center** — Upload **CSV**, binary **XLSX/XLS** (via SheetJS), or **JSON** with preview, automatic header detection, manual field mapping, validation, and duplicate flagging.
- **Review Explorer** — Full-text search, platform/rating/location/language/sentiment filters, sorting, pagination, detail drawer, multi-select, and bulk CSV export.
- **Export Center** — Download **CSV**, native binary **XLSX**, **JSON**, **Markdown**, or a printable **PDF report** with source attribution and coverage limitations.

> **Current Storage:** Works immediately using browser `localStorage` with zero setup. Cloud persistence and multi-user RLS are prepared in [supabase/migrations/20261226_reviewlens_schema.sql](supabase/migrations/20261226_reviewlens_schema.sql).

---

## How Analysis Works (Optional)

Analysis is **strictly optional** and never required to collect, clean, explore, or export reviews.

1. **Built-in Local Analyzer (Active Now — Zero API Key)**
   - Lives in `src/modules/reviewlens/analysis/local-analyzer.ts`.
   - Uses Trace's deterministic classifier (`src/intelligence/classification/classifier.ts`) on PII-redacted text (`analysisText`) + star rating alignment.
   - Produces:
     - **Sentiment classification** (`positive`, `neutral`, `negative`) per review.
     - **Intent tagging** (`praise`, `complaint`, `bug_report`, `feature_request`, `question`).
     - **Topic / theme buckets** (Reliability, Performance, Pricing, Support, Usability, Features, Delivery).
     - **Summary groupings** (positive experiences, negative experiences, complaints & bugs, customer expectations).
   - Every single output stores its `supportingReviewIds` referencing real reviews—never fabricated quotes or automatic product decisions.

2. **Cloud LLM Analysis (Gemini — Optional Extension)**
   - Can be configured server-side (never exposing `GEMINI_API_KEY` to the browser) for richer evidence-backed summaries and topic extraction.
   - Strictly restricted from the Vite client bundle via `envPrefix: ['VITE_']`.

---

## Local Development

```bash
npm install
npm run dev
```

Build & type-check:

```bash
npm run build
```

Run unit tests:

```bash
npx --no-install esbuild src/tests/trace-core.test.ts --bundle --platform=node --format=esm --outfile=dist-test/trace-core.test.mjs && node dist-test/trace-core.test.mjs
```

---

## Environment Variables

Copy `.env.example` to `.env` if connecting Supabase or deploying to Vercel:

```env
# Client-safe (exposed to browser via VITE_ prefix)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Server-only (never exposed to browser bundle)
DATABASE_URL=postgresql://postgres:password@db.your-project.supabase.co:5432/postgres
ALLOWED_ORIGIN=https://your-vercel-app.vercel.app
REQUIRE_API_AUTH=false
```

### Applying the Supabase Schema

Run [supabase/migrations/20261226_reviewlens_schema.sql](supabase/migrations/20261226_reviewlens_schema.sql) in the Supabase SQL Editor, or via:

```powershell
$env:DATABASE_URL="postgresql://..."
npx tsx scripts/migrate.ts
```

---

## Project Structure

```text
api/
  reviews/
    _guard.ts           # CORS, security headers, rate limit, optional JWT check
    preview.ts          # GET /api/reviews/preview
    fetch.ts            # POST /api/reviews/fetch
src/
  components/layout/    # AppShell, Sidebar, Header
  evidence/             # CSV, XLSX (SheetJS), JSON, Paste adapters + PII redactor
  intelligence/         # Reusable deterministic sentiment classifier
  lib/                  # Trace store, Auth context, Supabase client, theme
  modules/reviewlens/   # Core types, source registry, discovery, mapping, analysis, exporters
  pages/                # Dashboard, Projects, Overview, Sources, Discovery, Jobs, Imports, Reviews, Analysis, Exports, Settings, Auth
  tests/                # trace-core.test.ts
supabase/
  migrations/           # 20261226_reviewlens_schema.sql (UUIDs, strict RLS, Storage buckets)
```
