// Canonical ReviewLens Data Architecture

export type SourcePlatform =
  | 'google_play'
  | 'app_store'
  | 'google_maps'
  | 'trustpilot'
  | 'amazon'
  | 'csv'
  | 'xlsx'
  | 'json'
  | 'paste'
  | 'web';

export type CollectionMethod =
  | 'official_api'
  | 'public_feed'
  | 'manual_import'
  | 'authorized_connector'
  | 'unsupported';

export type SourceStatus =
  | 'discovered'
  | 'pending_approval'
  | 'supported'
  | 'authorization_required'
  | 'unsupported'
  | 'collecting'
  | 'completed'
  | 'partial'
  | 'failed';

export type CollectionJobStatus =
  | 'pending'
  | 'collecting'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'cancelled';

export type ImportStatus =
  | 'pending'
  | 'validating'
  | 'completed'
  | 'completed_with_warnings'
  | 'failed';

export type ExportFormat = 'csv' | 'xlsx' | 'json' | 'markdown' | 'pdf';

export type ExportScope =
  | 'all_reviews'
  | 'filtered_reviews'
  | 'selected_reviews'
  | 'ai_enriched'
  | 'source_summary'
  | 'collection_report';

export type AnalysisType =
  | 'sentiment'
  | 'topic_extraction'
  | 'positive_experience'
  | 'negative_experience'
  | 'complaint'
  | 'expectation'
  | 'theme_summary';

export interface ResearchProject {
  id: string;
  ownerId?: string;
  name: string;
  businessName: string;
  website?: string;
  description?: string;
  industry?: string;
  geography?: string;
  researchObjective?: string;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccessRequirement {
  type: 'none' | 'oauth' | 'api_key' | 'owner_account' | 'file_upload';
  label: string;
  description: string;
}

export interface SourceCapabilities {
  canValidateUrl: boolean;
  canPreviewMetadata: boolean;
  canCollectAutomatically: boolean;
  supportsPagination: boolean;
  supportsDateFilter: boolean;
  maxReviewsPerRun?: number;
  coverageNote: string;
}

export interface ValidationResult {
  isValid: boolean;
  platform: SourcePlatform;
  normalizedUrl?: string;
  externalIdentifier?: string;
  location?: string;
  error?: string;
  collectionMethod: CollectionMethod;
  accessRequirements: AccessRequirement[];
  capabilities: SourceCapabilities;
  suggestedStatus: SourceStatus;
}

export interface ReviewSource {
  id: string;
  projectId: string;
  platform: SourcePlatform;
  businessName?: string;
  url?: string;
  location?: string;
  collectionMethod: CollectionMethod;
  accessRequirements: AccessRequirement[];
  capabilities: SourceCapabilities;
  status: SourceStatus;
  metadata: Record<string, unknown>;
  lastCollectedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveryResult {
  id: string;
  projectId: string;
  platform: SourcePlatform;
  title: string;
  url: string;
  businessName?: string;
  location?: string;
  collectionMethod: CollectionMethod;
  accessRequirements: AccessRequirement[];
  status: 'discovered' | 'approved' | 'rejected';
  rationale?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface CollectionJob {
  id: string;
  projectId: string;
  sourceId: string;
  sourceLabel?: string;
  platform?: SourcePlatform;
  status: CollectionJobStatus;
  startedAt?: string;
  completedAt?: string;
  recordsRetrieved: number;
  recordsSkipped: number;
  duplicateRecords: number;
  failedRecords: number;
  paginationCursor?: string;
  pagesFetched: number;
  coverageLimitations?: string;
  errorDetails?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface RawReview {
  externalId?: string;
  platform: SourcePlatform;
  businessName?: string;
  location?: string;
  rating?: number;
  reviewTitle?: string;
  reviewText: string;
  authorName?: string;
  language?: string;
  reviewDate?: string;
  originalUrl?: string;
  rawPayload: Record<string, unknown>;
}

/**
 * Canonical ReviewRecord schema shared across all connectors and imports.
 */
export interface ReviewRecord {
  id: string;
  projectId: string;
  sourceId: string;
  importId?: string;
  collectionJobId?: string;

  externalId?: string;

  platform: string;
  businessName?: string;
  location?: string;

  rating?: number;
  reviewTitle?: string;
  reviewText: string;
  analysisText?: string;

  authorName?: string;
  language?: string;

  reviewDate?: string;
  collectedAt: string;

  originalUrl?: string;

  isDuplicate: boolean;
  fingerprint?: string;

  metadata: Record<string, unknown>;
  rawPayload?: Record<string, unknown>;
}

export interface ReviewAnalysis {
  id: string;
  projectId: string;
  reviewId?: string;
  analysisType: AnalysisType;
  sentiment?: 'positive' | 'neutral' | 'negative' | 'mixed';
  sentimentScore?: number;
  topics: string[];
  label?: string;
  summary?: string;
  supportingReviewIds: string[];
  confidence?: number;
  provider: string;
  model?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type CanonicalImportField =
  | 'reviewText'
  | 'reviewTitle'
  | 'rating'
  | 'authorName'
  | 'reviewDate'
  | 'platform'
  | 'businessName'
  | 'location'
  | 'language'
  | 'externalId'
  | 'originalUrl';

export type ImportFieldMapping = Record<CanonicalImportField, string | null>;

export interface ImportRecord {
  id: string;
  projectId: string;
  sourceId?: string;
  fileName: string;
  fileType: 'csv' | 'xlsx' | 'json' | 'paste';
  fileSize?: number;
  storagePath?: string;
  status: ImportStatus;
  columnMapping: ImportFieldMapping;
  totalRows: number;
  acceptedRows: number;
  duplicateRows: number;
  errorRows: number;
  errorSummary: { rowNumber: number; message: string }[];
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface ExportRecord {
  id: string;
  projectId: string;
  format: ExportFormat;
  scope: ExportScope;
  recordCount: number;
  fileName: string;
  storagePath?: string;
  filters?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface CollectionOptions {
  limit?: number;
  cursor?: string;
  language?: string;
  country?: string;
}

export interface ReviewSourceAdapter {
  platform: SourcePlatform;
  displayName: string;
  validateUrl(url: string): Promise<ValidationResult>;
  getCapabilities(): SourceCapabilities;
  getAccessRequirements(): AccessRequirement[];
  collectReviews?(
    source: ReviewSource,
    options: CollectionOptions
  ): AsyncIterable<RawReview>;
}

export interface AIProposedSolution {
  headline: string;
  rationale: string;
  actionSteps: string[];
  expectedImpact: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface PersistedAnalysisReport {
  projectId: string;
  provider: string;
  model: string;
  executiveSummary: string;
  themes: {
    label: string;
    sentiment: string;
    summary: string;
    problemDetail?: string;
    proposedSolution?: AIProposedSolution;
    supportingReviewIds: string[];
  }[];
  topComplaints: {
    label: string;
    summary: string;
    problemDetail?: string;
    proposedSolution?: AIProposedSolution;
    supportingReviewIds: string[];
  }[];
  topPraises: { label: string; summary: string; supportingReviewIds: string[] }[];
  limitations: string[];
  stats?: {
    totalRecords: number;
    averageRating: number | null;
    sourceDistribution: Record<string, number>;
    ratingDistribution: Record<string, number>;
  };
  usage?: {
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  };
  createdAt: string;
}

export interface PersistedResearchRunMeta {
  jobId: string;
  entityType: string;
  canonicalName: string;
  searchProvider: string;
  searchQueriesExecuted: number;
  pagesExtracted: number;
  failedRequests: number;
  retries: number;
  durationMs: number;
  budgetReached: boolean;
  duplicatesRemoved: number;
  irrelevantFiltered: number;
  coverageLimitations: string[];
  completedAt: string;
}
