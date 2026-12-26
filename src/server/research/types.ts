// Canonical Autonomous Customer Research Agent Types

export type EntityType =
  | 'mobile_app'
  | 'saas'
  | 'local_business'
  | 'physical_product'
  | 'service'
  | 'unknown';

export type ResearchContentType =
  | 'review'
  | 'discussion'
  | 'question'
  | 'answer'
  | 'comment'
  | 'complaint'
  | 'feedback'
  | 'article';

export type DiscoverySourceStatus =
  | 'discovered'
  | 'relevant'
  | 'irrelevant'
  | 'pending'
  | 'accessible'
  | 'authorization_required'
  | 'unsupported'
  | 'failed'
  | 'collected'
  | 'partially_collected';

export type ResearchStage =
  | 'identifying_subject'
  | 'planning_research'
  | 'discovering_sources'
  | 'checking_accessibility'
  | 'collecting_content'
  | 'cleaning_records'
  | 'preparing_dataset'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ResearchInput {
  subject: string;
  companyName?: string;
  websiteUrl?: string;
  appStoreUrl?: string;
  playStoreUrl?: string;
  additionalUrls?: string[];
  researchObjective?: string;
  country?: string;
  budget?: Partial<ResearchBudget>;
}

export interface ResearchBudget {
  maxSearchQueries: number;
  maxPages: number;
  maxRecords: number;
  maxCrawlDepth: number;
  maxAiTokens: number;
  maxEstimatedSpendUsd: number;
  concurrency: number;
}

export const DEFAULT_RESEARCH_BUDGET: ResearchBudget = {
  maxSearchQueries: 8,
  maxPages: 12,
  maxRecords: 300,
  maxCrawlDepth: 1,
  maxAiTokens: 120_000,
  maxEstimatedSpendUsd: 0.5,
  concurrency: 3,
};

export interface ResolvedEntity {
  subject: string;
  canonicalName: string;
  entityType: EntityType;
  confidence: number;
  officialWebsite?: string;
  playStoreUrl?: string;
  playStorePackageId?: string;
  appStoreUrl?: string;
  appStoreId?: string;
  aliases: string[];
  categories: string[];
  uncertaintyNote?: string;
}

export interface ResearchPlan {
  entityType: EntityType;
  objective: string;
  targetSourceCategories: string[];
  searchQueries: string[];
  useAppStores: boolean;
  useReddit: boolean;
  useHackerNews: boolean;
  useWebSearch: boolean;
  maxRecordsPerSource: number;
  stopConditions: string[];
  plannerEngine: 'gemini' | 'deterministic';
}

export interface SourceCandidate {
  id: string;
  name: string;
  domain: string;
  url: string;
  sourceType: string;
  contentTypeHint: ResearchContentType;
  status: DiscoverySourceStatus;
  relevanceScore: number;
  relevanceReason?: string;
  accessible: boolean;
  limitation?: string;
  adapterId: string;
  metadata: Record<string, unknown>;
}

export interface ResearchRecord {
  id: string;
  project_id: string;
  source_id: string;
  source_name: string;
  source_type: string;
  content_type: ResearchContentType;
  external_id?: string;
  author?: string;
  title?: string;
  content: string;
  original_content: string;
  rating?: number;
  rating_scale?: number;
  published_at?: string;
  collected_at: string;
  url: string;
  language?: string;
  is_relevant?: boolean;
  relevance_reason?: string;
  duplicate_of?: string;
  fingerprint: string;
  metadata: Record<string, unknown>;
}

export interface UsageReport {
  searchProvider: 'firecrawl' | 'exa' | 'tavily' | 'public_apis_only';
  searchQueriesExecuted: number;
  searchCreditsUsed: number;
  pagesExtracted: number;
  extractionCreditsUsed: number;
  aiInputTokens: number;
  aiOutputTokens: number;
  estimatedCostUsd: number;
  failedRequests: number;
  retries: number;
  durationMs: number;
  budgetReached: boolean;
}

export interface ResearchRunResult {
  jobId: string;
  stage: ResearchStage;
  progressPercent: number;
  entity: ResolvedEntity;
  plan: ResearchPlan;
  sources: SourceCandidate[];
  records: ResearchRecord[];
  duplicatesRemoved: number;
  irrelevantFiltered: number;
  coverageLimitations: string[];
  usage: UsageReport;
  stageLog: { stage: ResearchStage; message: string; timestamp: string }[];
}

export interface SearchHit {
  url: string;
  title: string;
  snippet?: string;
  domain: string;
  provider: 'firecrawl' | 'exa' | 'tavily';
}

export interface ExtractedPage {
  url: string;
  title?: string;
  markdown: string;
  metadata?: Record<string, unknown>;
  provider: 'firecrawl' | 'direct';
}

export interface SearchProvider {
  id: 'firecrawl' | 'exa' | 'tavily';
  isConfigured(): boolean;
  search(query: string, limit?: number): Promise<SearchHit[]>;
  extract?(url: string): Promise<ExtractedPage | null>;
}

export interface CollectionResult {
  source: SourceCandidate;
  records: ResearchRecord[];
  status: DiscoverySourceStatus;
  error?: string;
  limitation?: string;
}

export interface ResearchSourceAdapter {
  id: string;
  name: string;
  capabilities: string[];
  canHandle(input: { url?: string; entityType: EntityType }): Promise<boolean>;
  discover(input: ResearchInput, entity: ResolvedEntity): Promise<SourceCandidate[]>;
  collect(source: SourceCandidate, projectId: string, limit: number): Promise<CollectionResult>;
}
