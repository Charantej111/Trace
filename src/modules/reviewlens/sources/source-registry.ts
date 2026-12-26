import {
  AccessRequirement,
  CollectionMethod,
  SourceCapabilities,
  SourcePlatform,
  SourceStatus,
  ValidationResult,
} from '../types';

export interface PlatformDescriptor {
  platform: SourcePlatform;
  displayName: string;
  description: string;
  collectionMethod: CollectionMethod;
  defaultStatus: SourceStatus;
  accessRequirements: AccessRequirement[];
  capabilities: SourceCapabilities;
  urlHint?: string;
}

export const PLATFORM_REGISTRY: Record<SourcePlatform, PlatformDescriptor> = {
  google_play: {
    platform: 'google_play',
    displayName: 'Google Play Store',
    description: 'Collect public Android app reviews via the backend review endpoint or official Developer API.',
    collectionMethod: 'public_feed',
    defaultStatus: 'supported',
    accessRequirements: [
      {
        type: 'none',
        label: 'Public app URL',
        description: 'Requires a valid play.google.com/store/apps/details?id=... URL. Uses rate-limited collection; official Google Play Developer API requires owner credentials.',
      },
    ],
    capabilities: {
      canValidateUrl: true,
      canPreviewMetadata: true,
      canCollectAutomatically: true,
      supportsPagination: false,
      supportsDateFilter: false,
      maxReviewsPerRun: 100,
      coverageNote: 'Returns up to 100 most recent public reviews per run. Full historical archives require Google Play Developer Reply API (owner access) or CSV/JSON import.',
    },
    urlHint: 'https://play.google.com/store/apps/details?id=com.example.app',
  },
  app_store: {
    platform: 'app_store',
    displayName: 'Apple App Store',
    description: 'Collect recent iOS app reviews using Apple\'s public iTunes RSS customer reviews feed.',
    collectionMethod: 'public_feed',
    defaultStatus: 'supported',
    accessRequirements: [
      {
        type: 'none',
        label: 'Public App Store URL',
        description: 'Requires a valid apps.apple.com URL containing a numeric app ID (/id123456789).',
      },
    ],
    capabilities: {
      canValidateUrl: true,
      canPreviewMetadata: true,
      canCollectAutomatically: true,
      supportsPagination: false,
      supportsDateFilter: false,
      maxReviewsPerRun: 100,
      coverageNote: 'Apple RSS feeds expose recent reviews per storefront (capped by Apple). Complete review history requires App Store Connect API access or file import.',
    },
    urlHint: 'https://apps.apple.com/us/app/example/id123456789',
  },
  google_maps: {
    platform: 'google_maps',
    displayName: 'Google Maps / Business Profile',
    description: 'Requires authorized Google Business Profile OAuth credentials for the verified business owner.',
    collectionMethod: 'official_api',
    defaultStatus: 'authorization_required',
    accessRequirements: [
      {
        type: 'oauth',
        label: 'Google Business Profile OAuth',
        description: 'Official API access requires business owner OAuth authorization. Public Maps scraping is not performed.',
      },
    ],
    capabilities: {
      canValidateUrl: true,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: true,
      supportsDateFilter: true,
      coverageNote: 'Direct collection is unavailable until Google Business Profile OAuth is connected. You can import exported Google reviews via CSV/XLSX/JSON.',
    },
    urlHint: 'https://maps.google.com/?cid=...',
  },
  trustpilot: {
    platform: 'trustpilot',
    displayName: 'Trustpilot',
    description: 'Requires an authorized Trustpilot Business API key for automated review retrieval.',
    collectionMethod: 'official_api',
    defaultStatus: 'authorization_required',
    accessRequirements: [
      {
        type: 'api_key',
        label: 'Trustpilot Business API key',
        description: 'Official Trustpilot API requires a business account key. Automated scraping is not performed.',
      },
    ],
    capabilities: {
      canValidateUrl: true,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: true,
      supportsDateFilter: true,
      coverageNote: 'Connect a Trustpilot Business API key in Settings, or upload exported reviews through the Import Center.',
    },
    urlHint: 'https://www.trustpilot.com/review/example.com',
  },
  amazon: {
    platform: 'amazon',
    displayName: 'Amazon',
    description: 'No public review export API is available. Import collected Amazon review files manually.',
    collectionMethod: 'unsupported',
    defaultStatus: 'unsupported',
    accessRequirements: [
      {
        type: 'file_upload',
        label: 'Manual CSV/XLSX/JSON import',
        description: 'Amazon restricts automated review extraction. Export authorized datasets and upload via Import Center.',
      },
    ],
    capabilities: {
      canValidateUrl: true,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: false,
      supportsDateFilter: false,
      coverageNote: 'Automated collection is unsupported to respect platform terms. Use the Import Center with CSV, XLSX, or JSON files.',
    },
    urlHint: 'https://www.amazon.com/dp/B0...',
  },
  csv: {
    platform: 'csv',
    displayName: 'CSV File Import',
    description: 'Upload structured CSV exports with automatic column detection and manual mapping.',
    collectionMethod: 'manual_import',
    defaultStatus: 'supported',
    accessRequirements: [
      { type: 'file_upload', label: 'CSV file', description: 'Upload a .csv file via Import Center.' },
    ],
    capabilities: {
      canValidateUrl: false,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: false,
      supportsDateFilter: false,
      coverageNote: 'Supports full historical datasets supplied in the uploaded CSV file.',
    },
  },
  xlsx: {
    platform: 'xlsx',
    displayName: 'Excel Import (.xlsx)',
    description: 'Upload Excel spreadsheets with header detection and field mapping.',
    collectionMethod: 'manual_import',
    defaultStatus: 'supported',
    accessRequirements: [
      { type: 'file_upload', label: 'XLSX file', description: 'Upload a .xlsx or CSV-exported spreadsheet via Import Center.' },
    ],
    capabilities: {
      canValidateUrl: false,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: false,
      supportsDateFilter: false,
      coverageNote: 'For multi-sheet binary .xlsx files, convert to CSV or use the Import Center parser.',
    },
  },
  json: {
    platform: 'json',
    displayName: 'JSON File Import',
    description: 'Upload JSON arrays or nested review collections with automatic schema detection.',
    collectionMethod: 'manual_import',
    defaultStatus: 'supported',
    accessRequirements: [
      { type: 'file_upload', label: 'JSON file', description: 'Upload a .json file via Import Center.' },
    ],
    capabilities: {
      canValidateUrl: false,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: false,
      supportsDateFilter: false,
      coverageNote: 'Preserves full raw JSON payload alongside normalized review records.',
    },
  },
  paste: {
    platform: 'paste',
    displayName: 'Quick Text Capture',
    description: 'Paste raw customer reviews or quotes directly into the project dataset.',
    collectionMethod: 'manual_import',
    defaultStatus: 'supported',
    accessRequirements: [
      { type: 'none', label: 'Direct input', description: 'Paste one review per line or separated by blank lines.' },
    ],
    capabilities: {
      canValidateUrl: false,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: false,
      supportsDateFilter: false,
      coverageNote: 'Best for ad-hoc notes and small sets of copied quotes.',
    },
  },
  web: {
    platform: 'web',
    displayName: 'Public Review Website',
    description: 'Unclassified review URL. Automated collection is disabled until an approved connector is configured.',
    collectionMethod: 'unsupported',
    defaultStatus: 'unsupported',
    accessRequirements: [
      {
        type: 'file_upload',
        label: 'Import required',
        description: 'No official connector exists for this domain. Import exported review data manually.',
      },
    ],
    capabilities: {
      canValidateUrl: true,
      canPreviewMetadata: false,
      canCollectAutomatically: false,
      supportsPagination: false,
      supportsDateFilter: false,
      coverageNote: 'Tracked for source provenance only; automated scraping is intentionally disabled.',
    },
  },
};

export function detectPlatformFromUrl(rawUrl: string): SourcePlatform {
  try {
    const u = new URL(rawUrl.trim());
    const host = u.hostname.toLowerCase();
    if (host === 'play.google.com' || host.endsWith('.play.google.com') || host === 'market.android.com') {
      return 'google_play';
    }
    if (host === 'apps.apple.com' || host.endsWith('.apps.apple.com') || host === 'itunes.apple.com') {
      return 'app_store';
    }
    if (host.includes('google.') && (u.pathname.includes('/maps') || host.startsWith('maps.'))) {
      return 'google_maps';
    }
    if (host === 'trustpilot.com' || host.endsWith('.trustpilot.com')) {
      return 'trustpilot';
    }
    if (host.includes('amazon.')) {
      return 'amazon';
    }
    return 'web';
  } catch {
    return 'web';
  }
}

export function validateSourceUrl(rawUrl: string): ValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      isValid: false,
      platform: 'web',
      error: 'URL is required.',
      collectionMethod: 'unsupported',
      accessRequirements: PLATFORM_REGISTRY.web.accessRequirements,
      capabilities: PLATFORM_REGISTRY.web.capabilities,
      suggestedStatus: 'unsupported',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return {
      isValid: false,
      platform: 'web',
      error: 'Invalid URL syntax. Provide a complete URL starting with https://.',
      collectionMethod: 'unsupported',
      accessRequirements: PLATFORM_REGISTRY.web.accessRequirements,
      capabilities: PLATFORM_REGISTRY.web.capabilities,
      suggestedStatus: 'unsupported',
    };
  }

  const normalizedUrl = parsed.toString();
  const platform = detectPlatformFromUrl(normalizedUrl);
  const descriptor = PLATFORM_REGISTRY[platform];

  if (platform === 'google_play') {
    const idParam = parsed.searchParams.get('id')?.trim();
    if (!idParam || !/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(idParam)) {
      return {
        isValid: false,
        platform,
        normalizedUrl,
        error: 'Google Play URL must include a valid "?id=com.package.name" parameter.',
        collectionMethod: descriptor.collectionMethod,
        accessRequirements: descriptor.accessRequirements,
        capabilities: descriptor.capabilities,
        suggestedStatus: 'unsupported',
      };
    }
    return {
      isValid: true,
      platform,
      normalizedUrl,
      externalIdentifier: idParam,
      collectionMethod: descriptor.collectionMethod,
      accessRequirements: descriptor.accessRequirements,
      capabilities: descriptor.capabilities,
      suggestedStatus: 'supported',
    };
  }

  if (platform === 'app_store') {
    const match = parsed.pathname.match(/(?:\/([a-z]{2}))?(?:\/app\/[^/]+)?\/id(\d+)/i);
    const idQuery = parsed.searchParams.get('id')?.trim();
    const appId = match?.[2] || (idQuery && /^\d+$/.test(idQuery) ? idQuery : undefined);
    const country = (match?.[1] || parsed.searchParams.get('country') || 'us').toLowerCase();
    if (!appId) {
      return {
        isValid: false,
        platform,
        normalizedUrl,
        error: 'App Store URL must contain a numeric app ID (e.g. /id123456789).',
        collectionMethod: descriptor.collectionMethod,
        accessRequirements: descriptor.accessRequirements,
        capabilities: descriptor.capabilities,
        suggestedStatus: 'unsupported',
      };
    }
    return {
      isValid: true,
      platform,
      normalizedUrl,
      externalIdentifier: appId,
      location: country.toUpperCase(),
      collectionMethod: descriptor.collectionMethod,
      accessRequirements: descriptor.accessRequirements,
      capabilities: descriptor.capabilities,
      suggestedStatus: 'supported',
    };
  }

  return {
    isValid: true,
    platform,
    normalizedUrl,
    collectionMethod: descriptor.collectionMethod,
    accessRequirements: descriptor.accessRequirements,
    capabilities: descriptor.capabilities,
    suggestedStatus: descriptor.defaultStatus,
  };
}
