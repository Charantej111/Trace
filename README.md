# Trace

**Autonomous customer review research, cleaning, analysis, and export platform.**

Enter a product name, business name, website, or app store URL. Trace resolves the subject, plans targeted queries, discovers and collects accessible public feedback across multiple sources, deduplicates and cleans the dataset, runs evidence-backed AI analysis (with Gemini or local fallback), and exports clean research files.

---

## End-to-End Pipeline

```text
1. Research Input (product/business name, optional website & extra links)
      ↓
2. Entity Resolution (mobile_app / saas / local_business / physical_product / service)
      ↓
3. Dynamic Research Planner (category-specific queries + budget stop rules)
      ↓
4. Autonomous Discovery (Firecrawl → Exa → Tavily fallback + Play/App Store search)
      ↓
5. Accessibility & Safety Check (SSRF guard + restricted-domain handling)
      ↓
6. Collection (Google Play up to 1,000, App Store ~500 paginated, Reddit/HN, Firecrawl extract, OR CSV/XLSX/JSON import)
      ↓
7. Cleaning & Deduplication (verbatim text preserved, PII redacted, SHA-256 dedupe)
      ↓
8. Dataset Explorer (search, filters, sorting, pagination, detail drawer, multi-select)
      ↓
9. AI Analysis (server-side Gemini w/ deterministic stats & prompt-injection fencing; offline local fallback)
      ↓
10. Export Center (CSV, binary XLSX, JSON, Markdown, printable PDF report)
```

---

## Key Capabilities

- **Autonomous Research Agent (`/api/research/run`)**
  - Entity resolution & dynamic query planning inside `src/server/research/`.
  - Modular search providers with **automatic rate-limit fallback**: `SEARCH_PROVIDER` → **Firecrawl** (search + markdown extraction) → **Exa** (semantic discovery) → **Tavily** (fast search) → direct public APIs.
  - Budget limits (`maxSearchQueries`, `maxPages`, `maxRecords`, `maxEstimatedSpendUsd`) and persisted run metadata (`activeLastRun`).
- **Source Collection & Compliance**
  - **Google Play Store:** up to **1,000** recent public reviews per run.
  - **Apple App Store:** multi-page RSS pagination (up to **~500** recent reviews per storefront).
  - **Reddit & Hacker News:** exact-phrase filtered public discussions/comments.
  - **Restricted platforms** (`linkedin.com`, `quora.com`, `facebook.com`, `instagram.com`, `amazon.com`) are marked `authorization_required` rather than scraped.
- **8-Step Import Center** — Upload **CSV**, binary **XLSX/XLS** (SheetJS), or **JSON** with preview, header auto-detection, manual mapping, validation, and SHA-256 duplicate flagging.
- **Grounded AI Analysis (`/api/ai/analyze`)**
  - Centralized server-side model configuration (`GEMINI_CLASSIFY_MODEL`, `GEMINI_SYNTHESIS_MODEL`).
  - Deterministic backend statistics (never asks AI to invent percentages).
  - Prompt-injection fencing (`<untrusted_source_data>`) and hallucinated-ID filtering.
  - Persists executive summary, themes, top praises, top complaints, token usage, and limitations across refreshes.
  - Automatically falls back to the built-in local deterministic analyzer when `GEMINI_API_KEY` is unavailable.
- **Export Center** — Download **CSV**, native binary **XLSX**, **JSON**, **Markdown**, or a printable **PDF report** with source attribution and coverage limitations.
- **Code-Split SPA** — Route-level lazy loading keeps individual page chunks between `4–12 KB`.

---

## Security & Rate-Limit Safeguards

- **Strict key isolation:** `vite.config.ts` locks `envPrefix: ['VITE_']`. Server-only secrets (`FIRECRAWL_API_KEY`, `EXA_API_KEY`, `TAVILY_API_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`) are loaded exclusively into Node `process.env` and **never** enter the browser bundle.
- **SSRF protection:** Blocks `localhost`, loopback, RFC1918 private IPs, link-local `169.254.169.254`, IPv6 private ranges, and non-HTTP(S) schemes (e.g., `file://`).
- **Rate-limit retries:** `fetchWithRetry()` handles HTTP `429` (honoring `Retry-After`) and transient `502`/`503`/`504` errors with bounded exponential backoff + jitter.
- **API guard:** Per-IP sliding-window rate limiting (`30 req/min`), configurable CORS (`ALLOWED_ORIGIN`), and optional/enforceable JWT verification (`REQUIRE_API_AUTH=true`).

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

Run automated tests (15 tests, zero API credits consumed):

```bash
npx --no-install esbuild src/tests/research-agent.test.ts --bundle --platform=node --format=esm --packages=external --outfile=dist-test/research-agent.test.mjs && node dist-test/research-agent.test.mjs
npx --no-install esbuild src/tests/trace-core.test.ts --bundle --platform=node --format=esm --outfile=dist-test/trace-core.test.mjs && node dist-test/trace-core.test.mjs
```

---

## Environment Variables

Copy `.env.example` to `.env` (and mirror server-only vars in Vercel project settings):

```env
# Client-safe (exposed to browser via VITE_ prefix)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Server-only secrets (NEVER prefix with VITE_)
DATABASE_URL=postgresql://postgres:password@db.your-project.supabase.co:5432/postgres
ALLOWED_ORIGIN=https://your-vercel-app.vercel.app
REQUIRE_API_AUTH=false

# Search & Extraction Providers (Firecrawl preferred default)
SEARCH_PROVIDER=firecrawl
FIRECRAWL_API_KEY=fc-your-firecrawl-api-key
EXA_API_KEY=your-exa-api-key
TAVILY_API_KEY=tvly-your-tavily-api-key

# Gemini AI (Server-only)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_CLASSIFY_MODEL=gemini-2.5-flash-lite
GEMINI_SYNTHESIS_MODEL=gemini-2.5-flash
```

---

## Project Structure

```text
api/
  ai/analyze.ts                # Server-side Gemini synthesis w/ deterministic stats
  research/run.ts              # Controlled autonomous research agent endpoint
  reviews/
    _guard.ts                  # CORS, security headers, rate limit, optional JWT
    preview.ts                 # GET /api/reviews/preview
    fetch.ts                   # POST /api/reviews/fetch
    auto-research.ts           # Legacy public API search endpoint
src/
  components/layout/           # AppShell, Sidebar, Header
  evidence/                    # CSV, XLSX (SheetJS), JSON, Paste adapters + PII redactor
  intelligence/                # Reusable deterministic sentiment classifier
  lib/                         # Trace store, Auth context, Supabase client, theme
  modules/reviewlens/          # Canonical types, source registry, discovery, mapping, local analyzer, exporters
  pages/                       # Lazy-loaded pages (Dashboard, Projects, Discovery, Sources, Jobs, Imports, Reviews, Analysis, Exports, Settings, Auth)
  server/
    review-service.ts          # Google Play & paginated App Store collection
    auto-research-service.ts   # Play, App Store, Reddit, and HN search collectors
    research/                  # types, security (SSRF + retry), model-config, search-providers, entity-resolver, research-planner, orchestrator
  tests/
    trace-core.test.ts         # 10 unit tests
    research-agent.test.ts     # 5 tests (SSRF, prompt-injection, Mobile App, SaaS, Local Business)
supabase/
  migrations/
    20261226_reviewlens_schema.sql
```
