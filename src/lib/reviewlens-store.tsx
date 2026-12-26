import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  CollectionJob,
  DiscoveryResult,
  ExportFormat,
  ExportRecord,
  ExportScope,
  ImportFieldMapping,
  ImportRecord,
  PersistedAnalysisReport,
  PersistedResearchRunMeta,
  ResearchProject,
  ReviewAnalysis,
  ReviewRecord,
  ReviewSource,
  SourcePlatform,
  SourceStatus,
} from '@/modules/reviewlens/types';
import { PLATFORM_REGISTRY, validateSourceUrl } from '@/modules/reviewlens/sources/source-registry';
import { generateDiscoveryCandidates } from '@/modules/reviewlens/sources/discovery-engine';
import { normalizeReviewTextForDedupe, sha256Fingerprint } from '@/modules/reviewlens/imports/field-mapper';
import { runOptionalLocalAnalysis } from '@/modules/reviewlens/analysis/local-analyzer';
import {
  buildCsvExport,
  buildJsonExport,
  buildMarkdownExport,
  buildXlsxBlobExport,
  getExportFileExtension,
  openPrintablePdfExport,
  triggerFileDownload,
} from '@/modules/reviewlens/exports/exporters';
import { PiiRedactor } from '@/evidence/pii/pii-redactor';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface AISettings {
  enabled: boolean;
  provider: 'none' | 'local' | 'gemini';
  geminiModel: string;
}

interface ReviewLensState {
  projects: ResearchProject[];
  activeProjectId: string | null;
  sources: ReviewSource[];
  discoveryResults: DiscoveryResult[];
  collectionJobs: CollectionJob[];
  imports: ImportRecord[];
  reviews: ReviewRecord[];
  analyses: ReviewAnalysis[];
  analysisReports: Record<string, PersistedAnalysisReport>;
  lastRunByProject: Record<string, PersistedResearchRunMeta>;
  exports: ExportRecord[];
  aiSettings: AISettings;
}

interface ReviewLensContextType extends ReviewLensState {
  activeProject: ResearchProject | null;
  activeSources: ReviewSource[];
  activeDiscoveryResults: DiscoveryResult[];
  activeCollectionJobs: CollectionJob[];
  activeImports: ImportRecord[];
  activeReviews: ReviewRecord[];
  activeAnalyses: ReviewAnalysis[];
  activeAnalysisReport: PersistedAnalysisReport | null;
  activeLastRun: PersistedResearchRunMeta | null;
  activeExports: ExportRecord[];
  supabaseReady: boolean;

  setActiveProjectId: (id: string | null) => void;
  createProject: (input: Omit<ResearchProject, 'id' | 'createdAt' | 'updatedAt'>) => ResearchProject;
  updateProject: (id: string, updates: Partial<ResearchProject>) => void;
  archiveProject: (id: string) => void;
  deleteProject: (id: string) => void;

  addSourcesFromUrls: (projectId: string, urls: string[]) => ReviewSource[];
  updateSourceStatus: (sourceId: string, status: SourceStatus) => void;
  deleteSource: (sourceId: string) => void;

  runSourceDiscovery: (projectId: string) => DiscoveryResult[];
  approveDiscoveryResult: (resultId: string) => ReviewSource | null;
  rejectDiscoveryResult: (resultId: string) => void;

  runCollectionForSource: (sourceId: string, limit?: number) => Promise<CollectionJob>;
  runAutoResearchForProject: (
    projectId: string,
    query: string,
    options?: { limitPerSource?: number; country?: string }
  ) => Promise<{
    addedCount: number;
    duplicateCount: number;
    summaries: { platform: string; label: string; status: string; collectedCount: number; note: string; url?: string }[];
  }>;
  importReviewsFromRows: (input: {
    projectId: string;
    fileName: string;
    fileType: 'csv' | 'xlsx' | 'json' | 'paste';
    fileSize?: number;
    rows: Record<string, unknown>[];
    mapping: ImportFieldMapping;
  }) => Promise<ImportRecord>;

  runOptionalAnalysis: (projectId: string) => ReviewAnalysis[];
  saveAnalysisReport: (projectId: string, report: PersistedAnalysisReport) => void;
  clearAnalysesForProject: (projectId: string) => void;
  updateAISettings: (updates: Partial<AISettings>) => void;

  exportDataset: (input: {
    projectId: string;
    format: ExportFormat;
    scope: ExportScope;
    reviews: ReviewRecord[];
    filters?: Record<string, unknown>;
  }) => ExportRecord;
}

const STORAGE_KEY = 'reviewlens_workspace_v1';

const DEFAULT_STATE: ReviewLensState = {
  projects: [],
  activeProjectId: null,
  sources: [],
  discoveryResults: [],
  collectionJobs: [],
  imports: [],
  reviews: [],
  analyses: [],
  analysisReports: {},
  lastRunByProject: {},
  exports: [],
  aiSettings: {
    enabled: false,
    provider: 'local',
    geminiModel: 'gemini-3.6-flash',
  },
};

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const ReviewLensContext = createContext<ReviewLensContextType | null>(null);

export function ReviewLensProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ReviewLensState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ReviewLensState>;
        return {
          ...DEFAULT_STATE,
          ...parsed,
          aiSettings: {
            ...DEFAULT_STATE.aiSettings,
            ...(parsed.aiSettings || {}),
          },
        };
      }
    } catch {
      // ignore corrupted local storage
    }
    return DEFAULT_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const activeProject = useMemo(
    () => state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0] || null,
    [state.projects, state.activeProjectId]
  );

  const effectiveProjectId = activeProject?.id || null;

  const activeSources = useMemo(
    () => (effectiveProjectId ? state.sources.filter((s) => s.projectId === effectiveProjectId) : []),
    [state.sources, effectiveProjectId]
  );
  const activeDiscoveryResults = useMemo(
    () => (effectiveProjectId ? state.discoveryResults.filter((d) => d.projectId === effectiveProjectId) : []),
    [state.discoveryResults, effectiveProjectId]
  );
  const activeCollectionJobs = useMemo(
    () =>
      effectiveProjectId
        ? state.collectionJobs
            .filter((j) => j.projectId === effectiveProjectId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [state.collectionJobs, effectiveProjectId]
  );
  const activeImports = useMemo(
    () =>
      effectiveProjectId
        ? state.imports
            .filter((i) => i.projectId === effectiveProjectId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [state.imports, effectiveProjectId]
  );
  const activeReviews = useMemo(
    () => (effectiveProjectId ? state.reviews.filter((r) => r.projectId === effectiveProjectId) : []),
    [state.reviews, effectiveProjectId]
  );
  const activeAnalyses = useMemo(
    () => (effectiveProjectId ? state.analyses.filter((a) => a.projectId === effectiveProjectId) : []),
    [state.analyses, effectiveProjectId]
  );
  const activeAnalysisReport = effectiveProjectId ? state.analysisReports?.[effectiveProjectId] || null : null;
  const activeLastRun = effectiveProjectId ? state.lastRunByProject?.[effectiveProjectId] || null : null;
  const activeExports = useMemo(
    () =>
      effectiveProjectId
        ? state.exports
            .filter((e) => e.projectId === effectiveProjectId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [state.exports, effectiveProjectId]
  );

  const setActiveProjectId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, activeProjectId: id }));
  }, []);

  const createProject = useCallback((input: Omit<ResearchProject, 'id' | 'createdAt' | 'updatedAt'>): ResearchProject => {
    const now = new Date().toISOString();
    const project: ResearchProject = {
      ...input,
      id: makeId('proj'),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
      activeProjectId: project.id,
    }));
    return project;
  }, []);

  const updateProject = useCallback((id: string, updates: Partial<ResearchProject>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: now } : p)),
    }));
  }, []);

  const archiveProject = useCallback((id: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, archivedAt: p.archivedAt ? undefined : now, updatedAt: now } : p
      ),
    }));
  }, []);

  const deleteProject = useCallback((id: string) => {
    setState((prev) => {
      const remaining = prev.projects.filter((p) => p.id !== id);
      return {
        ...prev,
        projects: remaining,
        activeProjectId: prev.activeProjectId === id ? (remaining[0]?.id || null) : prev.activeProjectId,
        sources: prev.sources.filter((s) => s.projectId !== id),
        discoveryResults: prev.discoveryResults.filter((d) => d.projectId !== id),
        collectionJobs: prev.collectionJobs.filter((j) => j.projectId !== id),
        imports: prev.imports.filter((i) => i.projectId !== id),
        reviews: prev.reviews.filter((r) => r.projectId !== id),
        analyses: prev.analyses.filter((a) => a.projectId !== id),
        exports: prev.exports.filter((e) => e.projectId !== id),
      };
    });
  }, []);

  const addSourcesFromUrls = useCallback((projectId: string, rawUrls: string[]): ReviewSource[] => {
    const now = new Date().toISOString();
    const project = state.projects.find((p) => p.id === projectId);
    const created: ReviewSource[] = [];

    for (const raw of rawUrls) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const result = validateSourceUrl(trimmed);
      const source: ReviewSource = {
        id: makeId('src'),
        projectId,
        platform: result.platform,
        businessName: project?.businessName,
        url: result.normalizedUrl || trimmed,
        location: result.location,
        collectionMethod: result.collectionMethod,
        accessRequirements: result.accessRequirements,
        capabilities: result.capabilities,
        status: result.isValid ? result.suggestedStatus : 'unsupported',
        metadata: {
          externalIdentifier: result.externalIdentifier || null,
          validationError: result.error || null,
        },
        createdAt: now,
        updatedAt: now,
      };
      created.push(source);
    }

    if (created.length > 0) {
      setState((prev) => ({
        ...prev,
        sources: [...created, ...prev.sources],
      }));
    }

    return created;
  }, [state.projects]);

  const updateSourceStatus = useCallback((sourceId: string, status: SourceStatus) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      sources: prev.sources.map((s) => (s.id === sourceId ? { ...s, status, updatedAt: now } : s)),
    }));
  }, []);

  const deleteSource = useCallback((sourceId: string) => {
    setState((prev) => ({
      ...prev,
      sources: prev.sources.filter((s) => s.id !== sourceId),
      collectionJobs: prev.collectionJobs.filter((j) => j.sourceId !== sourceId),
      reviews: prev.reviews.filter((r) => r.sourceId !== sourceId),
    }));
  }, []);

  const runSourceDiscovery = useCallback((projectId: string): DiscoveryResult[] => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return [];
    const candidates = generateDiscoveryCandidates(project);
    setState((prev) => {
      const existingUrls = new Set(prev.discoveryResults.filter((d) => d.projectId === projectId).map((d) => d.url));
      const fresh = candidates.filter((c) => !existingUrls.has(c.url));
      return {
        ...prev,
        discoveryResults: [...fresh, ...prev.discoveryResults],
      };
    });
    return candidates;
  }, [state.projects]);

  const approveDiscoveryResult = useCallback((resultId: string): ReviewSource | null => {
    const candidate = state.discoveryResults.find((d) => d.id === resultId);
    if (!candidate) return null;
    const now = new Date().toISOString();
    const validation = validateSourceUrl(candidate.url);
    const descriptor = PLATFORM_REGISTRY[candidate.platform];

    const newSource: ReviewSource = {
      id: makeId('src'),
      projectId: candidate.projectId,
      platform: candidate.platform,
      businessName: candidate.businessName,
      url: validation.normalizedUrl || candidate.url,
      location: candidate.location,
      collectionMethod: descriptor.collectionMethod,
      accessRequirements: descriptor.accessRequirements,
      capabilities: descriptor.capabilities,
      status: validation.isValid ? validation.suggestedStatus : 'pending_approval',
      metadata: {
        discoveredFromId: candidate.id,
        rationale: candidate.rationale,
      },
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      discoveryResults: prev.discoveryResults.map((d) =>
        d.id === resultId ? { ...d, status: 'approved' } : d
      ),
      sources: [newSource, ...prev.sources],
    }));

    return newSource;
  }, [state.discoveryResults]);

  const rejectDiscoveryResult = useCallback((resultId: string) => {
    setState((prev) => ({
      ...prev,
      discoveryResults: prev.discoveryResults.map((d) =>
        d.id === resultId ? { ...d, status: 'rejected' } : d
      ),
    }));
  }, []);

  const runCollectionForSource = useCallback(
    async (sourceId: string, limit = 50): Promise<CollectionJob> => {
      const source = state.sources.find((s) => s.id === sourceId);
      if (!source) throw new Error('Source not found.');

      const now = new Date().toISOString();
      const jobId = makeId('job');
      const initialJob: CollectionJob = {
        id: jobId,
        projectId: source.projectId,
        sourceId: source.id,
        sourceLabel: source.businessName || source.url || source.platform,
        platform: source.platform,
        status: 'collecting',
        startedAt: now,
        recordsRetrieved: 0,
        recordsSkipped: 0,
        duplicateRecords: 0,
        failedRecords: 0,
        pagesFetched: 0,
        coverageLimitations: source.capabilities.coverageNote,
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        sources: prev.sources.map((s) => (s.id === sourceId ? { ...s, status: 'collecting', updatedAt: now } : s)),
        collectionJobs: [initialJob, ...prev.collectionJobs],
      }));

      if (!source.capabilities.canCollectAutomatically || !source.url) {
        const failedAt = new Date().toISOString();
        const failedJob: CollectionJob = {
          ...initialJob,
          status: 'failed',
          completedAt: failedAt,
          updatedAt: failedAt,
          errorDetails: {
            message:
              source.status === 'authorization_required'
                ? 'Authorization required for this platform. Connect credentials in Settings or import reviews manually.'
                : 'Automated collection is not supported for this source. Use the Import Center instead.',
          },
        };
        setState((prev) => ({
          ...prev,
          sources: prev.sources.map((s) => (s.id === sourceId ? { ...s, status: source.status, updatedAt: failedAt } : s)),
          collectionJobs: prev.collectionJobs.map((j) => (j.id === jobId ? failedJob : j)),
        }));
        return failedJob;
      }

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (isSupabaseConfigured() && supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.access_token) {
            headers.Authorization = `Bearer ${data.session.access_token}`;
          }
        }

        const res = await fetch('/api/reviews/fetch', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            url: source.url,
            platform: source.platform,
            limit,
          }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload.message || `Collection request failed with HTTP ${res.status}`);
        }

        const rawList = Array.isArray(payload.reviews) ? payload.reviews : [];
        const collectedAt = new Date().toISOString();
        const existingProjectReviews = state.reviews.filter((r) => r.projectId === source.projectId);
        const existingExternalIds = new Set(
          existingProjectReviews.filter((r) => r.externalId).map((r) => `${r.sourceId}:${r.externalId}`)
        );
        const existingFingerprints = new Set(
          existingProjectReviews.map((r) => r.fingerprint).filter(Boolean)
        );

        const newReviews: ReviewRecord[] = [];
        let duplicateRecords = 0;
        let recordsSkipped = 0;

        for (let i = 0; i < rawList.length; i++) {
          const r = rawList[i] as Record<string, unknown>;
          const reviewText = String(r.text || '').trim();
          if (!reviewText) {
            recordsSkipped++;
            continue;
          }

          const externalId = r.id ? String(r.id).trim() : undefined;
          const authorName = r.author ? String(r.author).trim() : undefined;
          const reviewDate = r.date ? String(r.date) : undefined;
          const fpKey = externalId
            ? `${source.platform}:${source.id}:${externalId}`
            : `${source.platform}:${normalizeReviewTextForDedupe(reviewText)}:${authorName || ''}:${reviewDate || ''}`;
          const fingerprint = await sha256Fingerprint(fpKey);

          const isDup =
            (externalId && existingExternalIds.has(`${source.id}:${externalId}`)) ||
            existingFingerprints.has(fingerprint);

          if (isDup) {
            duplicateRecords++;
          } else {
            if (externalId) existingExternalIds.add(`${source.id}:${externalId}`);
            existingFingerprints.add(fingerprint);
          }

          const pii = PiiRedactor.redact(reviewText);

          newReviews.push({
            id: makeId('rev'),
            projectId: source.projectId,
            sourceId: source.id,
            collectionJobId: jobId,
            externalId,
            platform: source.platform,
            businessName: String(payload.appName || source.businessName || ''),
            location: r.country ? String(r.country).toUpperCase() : source.location,
            rating: typeof r.rating === 'number' ? r.rating : undefined,
            reviewTitle: r.title ? String(r.title).trim() : undefined,
            reviewText,
            analysisText: pii.analysisText,
            authorName,
            language: 'en',
            reviewDate,
            collectedAt,
            originalUrl: source.url,
            isDuplicate: Boolean(isDup),
            fingerprint,
            metadata: {
              appVersion: r.version || undefined,
              thumbsUpCount: r.thumbsUpCount || undefined,
              hasPiiRedactions: pii.hasRedactions,
            },
            rawPayload: r,
          });
        }

        const completedJob: CollectionJob = {
          ...initialJob,
          status: payload.hasMore ? 'partial' : 'completed',
          completedAt: collectedAt,
          updatedAt: collectedAt,
          recordsRetrieved: newReviews.length,
          recordsSkipped,
          duplicateRecords,
          failedRecords: 0,
          pagesFetched: 1,
          coverageLimitations: payload.hasMore
            ? `Retrieved ${newReviews.length} review(s); more exist on platform. ${source.capabilities.coverageNote}`
            : source.capabilities.coverageNote,
        };

        setState((prev) => ({
          ...prev,
          sources: prev.sources.map((s) =>
            s.id === sourceId
              ? {
                  ...s,
                  businessName: String(payload.appName || s.businessName || ''),
                  status: payload.hasMore ? 'partial' : 'completed',
                  lastCollectedAt: collectedAt,
                  updatedAt: collectedAt,
                }
              : s
          ),
          collectionJobs: prev.collectionJobs.map((j) => (j.id === jobId ? completedJob : j)),
          reviews: [...newReviews.filter((r) => !r.isDuplicate), ...prev.reviews],
        }));

        return completedJob;
      } catch (err: unknown) {
        const error = err as Error;
        const failedAt = new Date().toISOString();
        const failedJob: CollectionJob = {
          ...initialJob,
          status: 'failed',
          completedAt: failedAt,
          updatedAt: failedAt,
          errorDetails: { message: error.message || 'Collection failed.' },
        };
        setState((prev) => ({
          ...prev,
          sources: prev.sources.map((s) => (s.id === sourceId ? { ...s, status: 'failed', updatedAt: failedAt } : s)),
          collectionJobs: prev.collectionJobs.map((j) => (j.id === jobId ? failedJob : j)),
        }));
        return failedJob;
      }
    },
    [state.sources, state.reviews]
  );

  const runAutoResearchForProject = useCallback(
    async (
      projectId: string,
      query: string,
      options: { limitPerSource?: number; country?: string } = {}
    ) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (isSupabaseConfigured() && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`;
        }
      }

      const res = await fetch('/api/research/run', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          projectId,
          subject: query.trim(),
          websiteUrl: state.projects.find((p) => p.id === projectId)?.website,
          country: options.country || 'us',
          budget: {
            maxRecords: Math.max(50, (options.limitPerSource || 50) * 4),
          },
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.message || `Autonomous research failed with HTTP ${res.status}`);
      }

      const discoveredSources = Array.isArray(payload.sources) ? payload.sources : [];
      const rawItems = Array.isArray(payload.records) ? payload.records : [];
      const now = new Date().toISOString();

      const existingReviews = state.reviews.filter((r) => r.projectId === projectId);
      const existingFingerprints = new Set(existingReviews.map((r) => r.fingerprint).filter(Boolean));
      const existingExternal = new Set(
        existingReviews.filter((r) => r.externalId).map((r) => `${r.platform}:${r.externalId}`)
      );

      const createdSources: ReviewSource[] = [];
      const sourceIdByKey = new Map<string, string>();
      const createdJobs: CollectionJob[] = [];
      const summaries: { platform: string; label: string; status: string; collectedCount: number; note: string; url?: string }[] = [];

      for (const s of discoveredSources) {
        const rawType = String(s.sourceType || 'web');
        const plat = (rawType === 'google_play' || rawType === 'app_store' ? rawType : 'web') as SourcePlatform;
        const descriptor = PLATFORM_REGISTRY[plat];
        const srcId = makeId('src');
        sourceIdByKey.set(s.id, srcId);
        sourceIdByKey.set(rawType, srcId);
        const collectedCount = Number(s.metadata?.collectedCount || 0);

        createdSources.push({
          id: srcId,
          projectId,
          platform: plat,
          businessName: String(s.name || s.domain || rawType),
          url: s.url,
          collectionMethod: rawType === 'reddit' || rawType === 'hacker_news' ? 'public_feed' : descriptor.collectionMethod,
          accessRequirements: [],
          capabilities: {
            ...descriptor.capabilities,
            coverageNote: String(s.limitation || s.relevanceReason || descriptor.capabilities.coverageNote),
          },
          status:
            s.status === 'collected'
              ? 'completed'
              : s.status === 'failed'
              ? 'failed'
              : s.status === 'authorization_required'
              ? 'authorization_required'
              : 'partial',
          metadata: { autoResearchQuery: query, originPlatform: rawType, domain: s.domain },
          lastCollectedAt: now,
          createdAt: now,
          updatedAt: now,
        });

        createdJobs.push({
          id: makeId('job'),
          projectId,
          sourceId: srcId,
          sourceLabel: String(s.name || s.domain || rawType),
          platform: plat,
          status: s.status === 'failed' ? 'failed' : s.status === 'collected' ? 'completed' : 'partial',
          startedAt: now,
          completedAt: now,
          recordsRetrieved: collectedCount,
          recordsSkipped: 0,
          duplicateRecords: 0,
          failedRecords: 0,
          pagesFetched: 1,
          coverageLimitations: String(s.limitation || s.relevanceReason || ''),
          createdAt: now,
          updatedAt: now,
        });

        summaries.push({
          platform: rawType,
          label: String(s.name || s.domain || rawType),
          status: s.status === 'collected' ? 'completed' : s.status === 'failed' ? 'failed' : 'partial',
          collectedCount,
          note: String(s.limitation || s.relevanceReason || `Discovered via ${payload.usage?.searchProvider || 'public_apis'}`),
          url: s.url,
        });
      }

      const freshReviews: ReviewRecord[] = [];
      let duplicateCount = Number(payload.duplicatesRemoved || 0);

      for (const item of rawItems) {
        const text = String(item.content || '').trim();
        if (!text) continue;
        const externalId = item.external_id ? String(item.external_id).trim() : undefined;
        const platform = String(item.source_type || 'web');
        const fpKey = externalId
          ? `${platform}:${externalId}`
          : `${platform}:${normalizeReviewTextForDedupe(text)}:${item.author || ''}:${item.published_at || ''}`;
        const fingerprint = item.fingerprint || (await sha256Fingerprint(fpKey));

        const isDup =
          (externalId && existingExternal.has(`${platform}:${externalId}`)) ||
          existingFingerprints.has(fingerprint);

        if (isDup) {
          duplicateCount++;
          continue;
        }
        if (externalId) existingExternal.add(`${platform}:${externalId}`);
        existingFingerprints.add(fingerprint);

        const pii = PiiRedactor.redact(text);
        freshReviews.push({
          id: String(item.id || makeId('rev')),
          projectId,
          sourceId: sourceIdByKey.get(item.source_id) || sourceIdByKey.get(platform) || createdSources[0]?.id || makeId('src'),
          externalId,
          platform,
          businessName: String(payload.entity?.canonicalName || query),
          location: undefined,
          rating: typeof item.rating === 'number' ? item.rating : undefined,
          reviewTitle: item.title || undefined,
          reviewText: text,
          analysisText: pii.analysisText,
          authorName: item.author || undefined,
          language: item.language || 'en',
          reviewDate: item.published_at || undefined,
          collectedAt: item.collected_at || now,
          originalUrl: item.url || undefined,
          isDuplicate: false,
          fingerprint,
          metadata: {
            contentType: item.content_type,
            relevanceReason: item.relevance_reason,
            autoResearchQuery: query,
            hasPiiRedactions: pii.hasRedactions,
          },
          rawPayload: item.metadata || {},
        });
      }

      const runMeta: PersistedResearchRunMeta = {
        jobId: String(payload.jobId || makeId('job')),
        entityType: String(payload.entity?.entityType || 'unknown'),
        canonicalName: String(payload.entity?.canonicalName || query),
        searchProvider: String(payload.usage?.searchProvider || 'public_apis_only'),
        searchQueriesExecuted: Number(payload.usage?.searchQueriesExecuted || 0),
        pagesExtracted: Number(payload.usage?.pagesExtracted || 0),
        failedRequests: Number(payload.usage?.failedRequests || 0),
        retries: Number(payload.usage?.retries || 0),
        durationMs: Number(payload.usage?.durationMs || 0),
        budgetReached: Boolean(payload.usage?.budgetReached),
        duplicatesRemoved: duplicateCount,
        irrelevantFiltered: Number(payload.irrelevantFiltered || 0),
        coverageLimitations: Array.isArray(payload.coverageLimitations) ? payload.coverageLimitations : [],
        completedAt: now,
      };

      setState((prev) => ({
        ...prev,
        sources: [...createdSources, ...prev.sources],
        collectionJobs: [...createdJobs, ...prev.collectionJobs],
        reviews: [...freshReviews, ...prev.reviews],
        lastRunByProject: {
          ...(prev.lastRunByProject || {}),
          [projectId]: runMeta,
        },
      }));

      return {
        addedCount: freshReviews.length,
        duplicateCount,
        summaries,
      };
    },
    [state.reviews]
  );

  const importReviewsFromRows = useCallback(
    async (input: {
      projectId: string;
      fileName: string;
      fileType: 'csv' | 'xlsx' | 'json' | 'paste';
      fileSize?: number;
      rows: Record<string, unknown>[];
      mapping: ImportFieldMapping;
    }): Promise<ImportRecord> => {
      const startedAt = new Date().toISOString();
      const importId = makeId('imp');
      const sourceId = makeId('src');
      const project = state.projects.find((p) => p.id === input.projectId);
      const descriptor = PLATFORM_REGISTRY[input.fileType as SourcePlatform] || PLATFORM_REGISTRY.csv;

      const source: ReviewSource = {
        id: sourceId,
        projectId: input.projectId,
        platform: input.fileType,
        businessName: project?.businessName,
        url: undefined,
        collectionMethod: 'manual_import',
        accessRequirements: descriptor.accessRequirements,
        capabilities: descriptor.capabilities,
        status: 'completed',
        metadata: { fileName: input.fileName, fileSize: input.fileSize || null },
        lastCollectedAt: startedAt,
        createdAt: startedAt,
        updatedAt: startedAt,
      };

      const existingReviews = state.reviews.filter((r) => r.projectId === input.projectId);
      const seenFingerprints = new Set(existingReviews.map((r) => r.fingerprint).filter(Boolean));
      const newReviews: ReviewRecord[] = [];
      const errors: { rowNumber: number; message: string }[] = [];
      let duplicateRows = 0;

      for (let i = 0; i < input.rows.length; i++) {
        const row = input.rows[i];
        const rawText = input.mapping.reviewText ? String(row[input.mapping.reviewText] ?? '').trim() : '';

        if (!rawText) {
          errors.push({ rowNumber: i + 1, message: 'Missing review text.' });
          continue;
        }

        const reviewTitle = input.mapping.reviewTitle ? String(row[input.mapping.reviewTitle] ?? '').trim() || undefined : undefined;
        const authorName = input.mapping.authorName ? String(row[input.mapping.authorName] ?? '').trim() || undefined : undefined;
        const platform =
          (input.mapping.platform ? String(row[input.mapping.platform] ?? '').trim().toLowerCase() : '') ||
          input.fileType;
        const businessName =
          (input.mapping.businessName ? String(row[input.mapping.businessName] ?? '').trim() : '') ||
          project?.businessName;
        const location = input.mapping.location ? String(row[input.mapping.location] ?? '').trim() || undefined : undefined;
        const language = input.mapping.language ? String(row[input.mapping.language] ?? '').trim() || 'en' : 'en';
        const externalId = input.mapping.externalId ? String(row[input.mapping.externalId] ?? '').trim() || undefined : undefined;
        const originalUrl = input.mapping.originalUrl ? String(row[input.mapping.originalUrl] ?? '').trim() || undefined : undefined;

        let rating: number | undefined;
        if (input.mapping.rating && row[input.mapping.rating] !== undefined && row[input.mapping.rating] !== '') {
          const parsedNum = Number(row[input.mapping.rating]);
          if (Number.isFinite(parsedNum) && parsedNum >= 0 && parsedNum <= 5) {
            rating = parsedNum;
          }
        }

        let reviewDate: string | undefined;
        if (input.mapping.reviewDate && row[input.mapping.reviewDate]) {
          const d = new Date(String(row[input.mapping.reviewDate]));
          if (!Number.isNaN(d.getTime())) {
            reviewDate = d.toISOString();
          }
        }

        const fpKey = externalId
          ? `${platform}:${externalId}`
          : `${platform}:${normalizeReviewTextForDedupe(rawText)}:${authorName || ''}:${reviewDate || ''}`;
        const fingerprint = await sha256Fingerprint(fpKey);
        const isDuplicate = seenFingerprints.has(fingerprint);
        if (isDuplicate) {
          duplicateRows++;
        } else {
          seenFingerprints.add(fingerprint);
        }

        const pii = PiiRedactor.redact(rawText);
        newReviews.push({
          id: makeId('rev'),
          projectId: input.projectId,
          sourceId,
          importId,
          externalId,
          platform,
          businessName,
          location,
          rating,
          reviewTitle,
          reviewText: rawText,
          analysisText: pii.analysisText,
          authorName,
          language,
          reviewDate,
          collectedAt: startedAt,
          originalUrl,
          isDuplicate,
          fingerprint,
          metadata: {
            fileName: input.fileName,
            rowNumber: i + 1,
            hasPiiRedactions: pii.hasRedactions,
          },
          rawPayload: row,
        });
      }

      const completedAt = new Date().toISOString();
      const importRecord: ImportRecord = {
        id: importId,
        projectId: input.projectId,
        sourceId,
        fileName: input.fileName,
        fileType: input.fileType,
        fileSize: input.fileSize,
        status: errors.length > 0 ? (newReviews.length > 0 ? 'completed_with_warnings' : 'failed') : 'completed',
        columnMapping: input.mapping,
        totalRows: input.rows.length,
        acceptedRows: newReviews.length,
        duplicateRows,
        errorRows: errors.length,
        errorSummary: errors.slice(0, 50),
        startedAt,
        completedAt,
        createdAt: startedAt,
      };

      setState((prev) => ({
        ...prev,
        sources: [source, ...prev.sources],
        imports: [importRecord, ...prev.imports],
        reviews: [...newReviews, ...prev.reviews],
      }));

      return importRecord;
    },
    [state.projects, state.reviews]
  );

  const runOptionalAnalysis = useCallback(
    (projectId: string): ReviewAnalysis[] => {
      const projectReviews = state.reviews.filter((r) => r.projectId === projectId);
      const outputs = runOptionalLocalAnalysis(projectId, projectReviews);
      setState((prev) => ({
        ...prev,
        analyses: [...outputs, ...prev.analyses.filter((a) => a.projectId !== projectId)],
      }));
      return outputs;
    },
    [state.reviews]
  );

  const saveAnalysisReport = useCallback((projectId: string, report: PersistedAnalysisReport) => {
    setState((prev) => ({
      ...prev,
      analysisReports: {
        ...(prev.analysisReports || {}),
        [projectId]: report,
      },
    }));
  }, []);

  const clearAnalysesForProject = useCallback((projectId: string) => {
    setState((prev) => {
      const nextReports = { ...(prev.analysisReports || {}) };
      delete nextReports[projectId];
      return {
        ...prev,
        analyses: prev.analyses.filter((a) => a.projectId !== projectId),
        analysisReports: nextReports,
      };
    });
  }, []);

  const updateAISettings = useCallback((updates: Partial<AISettings>) => {
    setState((prev) => ({
      ...prev,
      aiSettings: { ...prev.aiSettings, ...updates },
    }));
  }, []);

  const exportDataset = useCallback(
    (input: {
      projectId: string;
      format: ExportFormat;
      scope: ExportScope;
      reviews: ReviewRecord[];
      filters?: Record<string, unknown>;
    }): ExportRecord => {
      const project = state.projects.find((p) => p.id === input.projectId);
      const projectSources = state.sources.filter((s) => s.projectId === input.projectId);
      const projectAnalyses = state.analyses.filter((a) => a.projectId === input.projectId);
      const analysesByReviewId = new Map<string, ReviewAnalysis>();
      projectAnalyses.forEach((a) => {
        if (a.reviewId && a.analysisType === 'sentiment') analysesByReviewId.set(a.reviewId, a);
      });

      const coverageLimitations = Array.from(
        new Set(projectSources.map((s) => s.capabilities.coverageNote).filter(Boolean))
      );

      const safeSlug = (project?.name || 'trace-dataset').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const ext = getExportFileExtension(input.format);
      const fileName = `${safeSlug}-${input.scope}-${new Date().toISOString().slice(0, 10)}.${ext}`;

      if (input.format === 'csv') {
        const csv = buildCsvExport(input.reviews, analysesByReviewId);
        triggerFileDownload(csv, fileName, 'text/csv;charset=utf-8;');
      } else if (input.format === 'xlsx') {
        const blob = buildXlsxBlobExport(input.reviews, analysesByReviewId);
        triggerFileDownload(
          blob,
          fileName,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
      } else if (input.format === 'json') {
        const json = buildJsonExport({
          projectName: project?.name || 'Research Project',
          businessName: project?.businessName || '',
          scope: input.scope,
          exportedAt: new Date().toISOString(),
          sources: projectSources,
          reviews: input.reviews,
          analyses: input.scope === 'ai_enriched' ? projectAnalyses : [],
          coverageLimitations,
        });
        triggerFileDownload(json, fileName, 'application/json');
      } else if (input.format === 'markdown') {
        const md = buildMarkdownExport({
          projectName: project?.name || 'Research Project',
          businessName: project?.businessName || '',
          scope: input.scope,
          sources: projectSources,
          reviews: input.reviews,
          analyses: input.scope === 'ai_enriched' ? projectAnalyses : [],
          coverageLimitations,
        });
        triggerFileDownload(md, fileName, 'text/markdown;charset=utf-8;');
      } else if (input.format === 'pdf') {
        openPrintablePdfExport({
          projectName: project?.name || 'Research Project',
          businessName: project?.businessName || '',
          reviews: input.reviews,
          sources: projectSources,
          coverageLimitations,
        });
      }

      const record: ExportRecord = {
        id: makeId('exp'),
        projectId: input.projectId,
        format: input.format,
        scope: input.scope,
        recordCount: input.reviews.length,
        fileName,
        filters: input.filters,
        metadata: { coverageLimitations },
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        exports: [record, ...prev.exports],
      }));

      return record;
    },
    [state.projects, state.sources, state.analyses]
  );

  const value: ReviewLensContextType = {
    ...state,
    activeProject,
    activeSources,
    activeDiscoveryResults,
    activeCollectionJobs,
    activeImports,
    activeReviews,
    activeAnalyses,
    activeAnalysisReport,
    activeLastRun,
    activeExports,
    supabaseReady: isSupabaseConfigured(),
    setActiveProjectId,
    createProject,
    updateProject,
    archiveProject,
    deleteProject,
    addSourcesFromUrls,
    updateSourceStatus,
    deleteSource,
    runSourceDiscovery,
    approveDiscoveryResult,
    rejectDiscoveryResult,
    runCollectionForSource,
    runAutoResearchForProject,
    importReviewsFromRows,
    runOptionalAnalysis,
    saveAnalysisReport,
    clearAnalysesForProject,
    updateAISettings,
    exportDataset,
  };

  return <ReviewLensContext.Provider value={value}>{children}</ReviewLensContext.Provider>;
}

export function useReviewLens(): ReviewLensContextType {
  const ctx = useContext(ReviewLensContext);
  if (!ctx) {
    throw new Error('useReviewLens must be used inside ReviewLensProvider');
  }
  return ctx;
}
