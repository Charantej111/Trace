// Controlled Multi-Stage Autonomous Research Orchestrator
// Stages: identifying_subject -> planning_research -> discovering_sources
//         -> checking_accessibility -> collecting_content -> cleaning_records -> preparing_dataset -> completed

import crypto from 'node:crypto';
import {
  DEFAULT_RESEARCH_BUDGET,
  ResearchBudget,
  ResearchContentType,
  ResearchInput,
  ResearchRecord,
  ResearchRunResult,
  ResearchStage,
  SearchProvider,
  SourceCandidate,
  UsageReport,
} from './types';
import { resolveEntity } from './entity-resolver';
import { buildResearchPlan } from './research-planner';
import { getConfiguredSearchProviders } from './search-providers';
import { extractDomain, validateSafeExternalUrl } from './security';
import { runAutoResearch } from '../auto-research-service';

export interface OrchestratorOptions {
  projectId: string;
  searchProviderOverride?: SearchProvider | null;
  skipLivePublicApis?: boolean;
  onStage?: (stage: ResearchStage, message: string, progress: number) => void;
  signal?: AbortSignal;
}

const RESTRICTED_DOMAINS = ['linkedin.com', 'quora.com', 'facebook.com', 'instagram.com', 'amazon.com'];

function hashFingerprint(input: string): string {
  return `sha256-${crypto.createHash('sha256').update(input).digest('hex').slice(0, 32)}`;
}

function normalizeForDedupe(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ');
}

function classifySourceFromUrl(url: string): { sourceType: string; contentType: ResearchContentType } {
  const domain = extractDomain(url);
  if (domain.includes('play.google.com')) return { sourceType: 'google_play', contentType: 'review' };
  if (domain.includes('apps.apple.com')) return { sourceType: 'app_store', contentType: 'review' };
  if (domain.includes('reddit.com')) return { sourceType: 'reddit', contentType: 'discussion' };
  if (domain.includes('news.ycombinator.com')) return { sourceType: 'hacker_news', contentType: 'comment' };
  if (domain.includes('trustpilot.com') || domain.includes('g2.com') || domain.includes('capterra.com')) {
    return { sourceType: 'review_platform', contentType: 'review' };
  }
  return { sourceType: 'web', contentType: 'article' };
}

function isRestrictedDomain(domain: string): boolean {
  return RESTRICTED_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`));
}

export async function runAutonomousResearch(
  input: ResearchInput,
  options: OrchestratorOptions
): Promise<ResearchRunResult> {
  const startedAt = Date.now();
  const jobId = `res-${crypto.randomUUID()}`;
  const budget: ResearchBudget = {
    ...DEFAULT_RESEARCH_BUDGET,
    ...(input.budget || {}),
  };

  const stageLog: { stage: ResearchStage; message: string; timestamp: string }[] = [];
  const logStage = (stage: ResearchStage, message: string, progress: number) => {
    stageLog.push({ stage, message, timestamp: new Date().toISOString() });
    options.onStage?.(stage, message, progress);
  };

  const usage: UsageReport = {
    searchProvider: 'public_apis_only',
    searchQueriesExecuted: 0,
    searchCreditsUsed: 0,
    pagesExtracted: 0,
    extractionCreditsUsed: 0,
    aiInputTokens: 0,
    aiOutputTokens: 0,
    estimatedCostUsd: 0,
    failedRequests: 0,
    retries: 0,
    durationMs: 0,
    budgetReached: false,
  };

  const coverageLimitations: string[] = [];
  const sources: SourceCandidate[] = [];
  const records: ResearchRecord[] = [];
  let duplicatesRemoved = 0;
  let irrelevantFiltered = 0;

  // Stage 1: Entity Resolution
  logStage('identifying_subject', `Resolving entity for "${input.subject}"`, 10);
  const entity = resolveEntity(input);
  if (entity.uncertaintyNote) coverageLimitations.push(entity.uncertaintyNote);

  // Stage 2: Dynamic Research Planning
  logStage('planning_research', `Building research plan for ${entity.entityType}`, 22);
  const plan = buildResearchPlan(input, entity, budget);

  // Stage 3: Autonomous Source Discovery
  logStage('discovering_sources', 'Discovering relevant public sources', 35);
  const seenUrls = new Set<string>();
  const addCandidate = (candidate: SourceCandidate) => {
    const key = candidate.url.toLowerCase().replace(/\/+$/, '');
    if (seenUrls.has(key)) return;
    seenUrls.add(key);
    sources.push(candidate);
  };

  // Seed user-supplied URLs first
  const seedUrls = [
    entity.playStoreUrl,
    entity.appStoreUrl,
    entity.officialWebsite,
    ...(input.additionalUrls || []),
  ].filter((u): u is string => Boolean(u && u.trim()));

  for (const url of seedUrls) {
    const check = validateSafeExternalUrl(url);
    if (!check.allowed || !check.normalizedUrl) continue;
    const domain = extractDomain(check.normalizedUrl);
    const classified = classifySourceFromUrl(check.normalizedUrl);
    addCandidate({
      id: `src-${crypto.randomUUID().slice(0, 8)}`,
      name: domain,
      domain,
      url: check.normalizedUrl,
      sourceType: classified.sourceType,
      contentTypeHint: classified.contentType,
      status: 'relevant',
      relevanceScore: 1,
      relevanceReason: 'Provided in research input.',
      accessible: !isRestrictedDomain(domain),
      adapterId: classified.sourceType,
      metadata: { origin: 'user_input' },
    });
  }

  // Search provider discovery with automatic fallback (Firecrawl -> Exa -> Tavily)
  const providerChain =
    options.searchProviderOverride !== undefined
      ? options.searchProviderOverride
        ? [options.searchProviderOverride]
        : []
      : getConfiguredSearchProviders();

  const searchProvider = providerChain[0] || null;

  if (searchProvider && plan.useWebSearch) {
    usage.searchProvider = searchProvider.id;
    for (const q of plan.searchQueries) {
      if (options.signal?.aborted) break;
      if (usage.searchQueriesExecuted >= budget.maxSearchQueries) {
        usage.budgetReached = true;
        coverageLimitations.push(`Stopped search discovery at maxSearchQueries (${budget.maxSearchQueries}).`);
        break;
      }

      let hits: Awaited<ReturnType<SearchProvider['search']>> | null = null;
      for (const provider of providerChain) {
        try {
          usage.searchQueriesExecuted++;
          usage.searchCreditsUsed++;
          hits = await provider.search(q, 5);
          usage.searchProvider = provider.id;
          break;
        } catch {
          usage.failedRequests++;
          usage.retries++;
        }
      }

      if (!hits) continue;

      for (const hit of hits) {
        const check = validateSafeExternalUrl(hit.url);
        if (!check.allowed || !check.normalizedUrl) continue;
        const domain = extractDomain(check.normalizedUrl);
        const classified = classifySourceFromUrl(check.normalizedUrl);
        addCandidate({
          id: `src-${crypto.randomUUID().slice(0, 8)}`,
          name: hit.title || domain,
          domain,
          url: check.normalizedUrl,
          sourceType: classified.sourceType,
          contentTypeHint: classified.contentType,
          status: isRestrictedDomain(domain) ? 'authorization_required' : 'relevant',
          relevanceScore: 0.8,
          relevanceReason: hit.snippet || `Discovered via ${usage.searchProvider} query: ${q}`,
          accessible: !isRestrictedDomain(domain),
          limitation: isRestrictedDomain(domain)
            ? 'Platform restricts automated extraction; manual import recommended.'
            : undefined,
          adapterId: usage.searchProvider,
          metadata: { query: q, provider: usage.searchProvider },
        });
      }
    }
  } else {
    coverageLimitations.push(
      'No web search provider API key configured (FIRECRAWL_API_KEY / EXA_API_KEY / TAVILY_API_KEY); ran discovery with direct public APIs only.'
    );
  }

  // Stage 4: Accessibility Check
  logStage('checking_accessibility', `Checking accessibility for ${sources.length} source(s)`, 50);
  for (const src of sources) {
    if (isRestrictedDomain(src.domain)) {
      src.accessible = false;
      src.status = 'authorization_required';
      src.limitation = src.limitation || 'Restricted domain (login/anti-bot protection). Automated scraping disabled.';
    } else if (src.status === 'relevant') {
      src.status = 'accessible';
    }
  }

  // Stage 5: Autonomous Collection
  logStage('collecting_content', 'Collecting accessible reviews and discussions', 65);
  const collectedAt = new Date().toISOString();

  // 5a. Public APIs (Play Store, App Store, Reddit, HN)
  if (!options.skipLivePublicApis) {
    try {
      const auto = await runAutoResearch(entity.canonicalName, {
        limitPerSource: plan.maxRecordsPerSource,
        country: input.country || 'us',
      });

      for (const s of auto.sources) {
        addCandidate({
          id: `src-${crypto.randomUUID().slice(0, 8)}`,
          name: s.label,
          domain: s.url ? extractDomain(s.url) : s.platform,
          url: s.url || `https://${s.platform}`,
          sourceType: s.platform,
          contentTypeHint: s.platform === 'reddit' ? 'discussion' : s.platform === 'hacker_news' ? 'comment' : 'review',
          status: s.status === 'completed' ? 'collected' : s.status === 'failed' ? 'failed' : 'partially_collected',
          relevanceScore: s.collectedCount > 0 ? 0.92 : 0.4,
          accessible: s.status !== 'failed',
          limitation: s.note,
          adapterId: s.platform,
          metadata: { collectedCount: s.collectedCount },
        });
      }

      for (const item of auto.items) {
        if (records.length >= budget.maxRecords) {
          usage.budgetReached = true;
          coverageLimitations.push(`Stopped collection at maxRecords (${budget.maxRecords}).`);
          break;
        }
        const contentType: ResearchContentType =
          item.platform === 'reddit' ? 'discussion' : item.platform === 'hacker_news' ? 'comment' : 'review';
        records.push({
          id: `rec-${crypto.randomUUID().slice(0, 12)}`,
          project_id: options.projectId,
          source_id: item.platform,
          source_name: item.platform,
          source_type: item.platform,
          content_type: contentType,
          external_id: item.externalId,
          author: item.authorName,
          title: item.reviewTitle,
          content: item.reviewText,
          original_content: item.reviewText,
          rating: item.rating,
          rating_scale: item.rating !== undefined ? 5 : undefined,
          published_at: item.reviewDate,
          collected_at: collectedAt,
          url: item.originalUrl,
          language: 'en',
          fingerprint: hashFingerprint(`${item.platform}:${item.externalId || normalizeForDedupe(item.reviewText)}`),
          metadata: item.rawPayload,
        });
      }
    } catch {
      usage.failedRequests++;
      coverageLimitations.push('One or more public review APIs failed during collection.');
    }
  }

  // 5b. Firecrawl page extraction for accessible discovered web sources
  if (searchProvider?.extract) {
    const extractTargets = sources
      .filter((s) => s.accessible && s.sourceType === 'review_platform' || (s.accessible && s.sourceType === 'web'))
      .slice(0, budget.maxPages);

    for (const src of extractTargets) {
      if (usage.pagesExtracted >= budget.maxPages || records.length >= budget.maxRecords) {
        usage.budgetReached = true;
        break;
      }
      try {
        const page = await searchProvider.extract(src.url);
        if (!page || !page.markdown.trim()) continue;
        usage.pagesExtracted++;
        usage.extractionCreditsUsed++;
        src.status = 'collected';
        records.push({
          id: `rec-${crypto.randomUUID().slice(0, 12)}`,
          project_id: options.projectId,
          source_id: src.id,
          source_name: src.domain,
          source_type: src.sourceType,
          content_type: src.contentTypeHint,
          title: page.title || src.name,
          content: page.markdown.slice(0, 4000),
          original_content: page.markdown.slice(0, 4000),
          collected_at: collectedAt,
          url: page.url,
          fingerprint: hashFingerprint(`web:${page.url}:${normalizeForDedupe(page.markdown.slice(0, 400))}`),
          metadata: { extractedVia: page.provider },
        });
      } catch {
        src.status = 'failed';
        usage.failedRequests++;
      }
    }
  }

  // Stage 6: Cleaning, Exact/Near-Duplicate Detection & Relevance Filtering
  logStage('cleaning_records', 'Cleaning, deduplicating, and filtering records', 85);
  const seenFingerprints = new Set<string>();
  const cleanedRecords: ResearchRecord[] = [];
  const subjectToken = entity.canonicalName.toLowerCase();

  for (const rec of records) {
    const norm = normalizeForDedupe(rec.content);
    if (norm.length < 10) {
      irrelevantFiltered++;
      continue;
    }

    if (seenFingerprints.has(rec.fingerprint)) {
      duplicatesRemoved++;
      continue;
    }
    seenFingerprints.add(rec.fingerprint);

    const isDirectStoreReview = rec.source_type === 'google_play' || rec.source_type === 'app_store';
    const mentionsSubject =
      isDirectStoreReview ||
      rec.content.toLowerCase().includes(subjectToken) ||
      (rec.title || '').toLowerCase().includes(subjectToken);

    cleanedRecords.push({
      ...rec,
      is_relevant: mentionsSubject,
      relevance_reason: mentionsSubject
        ? isDirectStoreReview
          ? 'Direct app store review for resolved entity.'
          : `Contains entity name "${entity.canonicalName}".`
        : 'Flagged for review: does not explicitly mention entity name.',
    });
  }

  // Stage 7: Preparing Dataset
  logStage('preparing_dataset', `Prepared ${cleanedRecords.length} clean record(s)`, 95);
  usage.durationMs = Date.now() - startedAt;

  logStage('completed', `Research completed with ${cleanedRecords.length} record(s) from ${sources.length} source(s).`, 100);

  return {
    jobId,
    stage: 'completed',
    progressPercent: 100,
    entity,
    plan,
    sources,
    records: cleanedRecords,
    duplicatesRemoved,
    irrelevantFiltered,
    coverageLimitations: Array.from(new Set(coverageLimitations)),
    usage,
    stageLog,
  };
}
