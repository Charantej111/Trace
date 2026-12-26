import { DiscoveryResult, ResearchProject } from '../types';
import { PLATFORM_REGISTRY, validateSourceUrl } from './source-registry';

/**
 * Generates legitimate candidate review-source URLs/search links from project context
 * for user review and approval. Never auto-collects and never treats snippets as reviews.
 */
export function generateDiscoveryCandidates(project: ResearchProject): DiscoveryResult[] {
  const business = project.businessName.trim();
  const domain = extractDomain(project.website);
  const location = project.geography?.trim();
  const now = new Date().toISOString();

  const encodedName = encodeURIComponent(business);
  const encodedLocation = location ? encodeURIComponent(`${business} ${location}`) : encodedName;

  const rawCandidates: Array<{
    platform: DiscoveryResult['platform'];
    title: string;
    url: string;
    rationale: string;
  }> = [
    {
      platform: 'google_play',
      title: `Google Play Store — ${business}`,
      url: `https://play.google.com/store/search?q=${encodedName}&c=apps`,
      rationale: 'Locate the official Android package URL (?id=...) to enable supported review collection.',
    },
    {
      platform: 'app_store',
      title: `Apple App Store — ${business}`,
      url: `https://www.apple.com/us/search/${encodedName}?src=globalnav`,
      rationale: 'Locate the official apps.apple.com/.../id123456789 URL to enable iOS RSS feed collection.',
    },
    {
      platform: 'google_maps',
      title: `Google Maps — ${business}${location ? ` (${location})` : ''}`,
      url: `https://www.google.com/maps/search/?api=1&query=${encodedLocation}`,
      rationale: 'Verify business locations. Automated collection requires Google Business Profile OAuth.',
    },
    ...(domain
      ? [
          {
            platform: 'trustpilot' as const,
            title: `Trustpilot — ${domain}`,
            url: `https://www.trustpilot.com/review/${domain}`,
            rationale: 'Candidate derived from the project website domain. Requires Trustpilot Business API key or manual import.',
          },
        ]
      : [
          {
            platform: 'trustpilot' as const,
            title: `Trustpilot Search — ${business}`,
            url: `https://www.trustpilot.com/search?query=${encodedName}`,
            rationale: 'Search for a verified Trustpilot profile. Requires Trustpilot Business API key or manual import.',
          },
        ]),
    {
      platform: 'amazon',
      title: `Amazon — ${business}`,
      url: `https://www.amazon.com/s?k=${encodedName}`,
      rationale: 'Amazon does not permit automated scraping. Track source provenance and import authorized files manually.',
    },
  ];

  return rawCandidates.map((c, idx) => {
    const validated = validateSourceUrl(c.url);
    const descriptor = PLATFORM_REGISTRY[c.platform];
    return {
      id: `disc-${project.id.slice(0, 8)}-${idx}-${Date.now()}`,
      projectId: project.id,
      platform: c.platform,
      title: c.title,
      url: validated.normalizedUrl || c.url,
      businessName: business,
      location: location || undefined,
      collectionMethod: descriptor.collectionMethod,
      accessRequirements: descriptor.accessRequirements,
      status: 'discovered',
      rationale: c.rationale,
      metadata: {
        isSearchLink: c.url.includes('search') || c.url.includes('s?k='),
        sourceDomain: domain || null,
      },
      createdAt: now,
    };
  });
}

function extractDomain(website?: string): string | null {
  if (!website || !website.trim()) return null;
  try {
    const u = new URL(website.trim().startsWith('http') ? website.trim() : `https://${website.trim()}`);
    return u.hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return null;
  }
}
