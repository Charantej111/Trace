import assert from 'node:assert/strict';
import { detectPlatformFromUrl, validateSourceUrl } from '../modules/reviewlens/sources/source-registry';
import { generateDiscoveryCandidates } from '../modules/reviewlens/sources/discovery-engine';
import {
  autoMapHeaders,
  normalizeReviewTextForDedupe,
  sha256Fingerprint,
} from '../modules/reviewlens/imports/field-mapper';
import { buildCsvExport, buildJsonExport, buildMarkdownExport } from '../modules/reviewlens/exports/exporters';
import { runOptionalLocalAnalysis } from '../modules/reviewlens/analysis/local-analyzer';
import type { ResearchProject, ReviewAnalysis, ReviewRecord, ReviewSource } from '../modules/reviewlens/types';

async function runTests() {
  let passed = 0;
  const test = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed++;
    console.log(`✓ ${name}`);
  };

  // 1. Source detection & validation
  await test('detects Google Play URL and validates package id', () => {
    const res = validateSourceUrl('https://play.google.com/store/apps/details?id=com.spotify.music');
    assert.equal(res.isValid, true);
    assert.equal(res.platform, 'google_play');
    assert.equal(res.externalIdentifier, 'com.spotify.music');
    assert.equal(res.suggestedStatus, 'supported');
  });

  await test('rejects Google Play URL missing package id', () => {
    const res = validateSourceUrl('https://play.google.com/store/apps');
    assert.equal(res.isValid, false);
    assert.equal(res.platform, 'google_play');
  });

  await test('detects Apple App Store URL with storefront and numeric id', () => {
    const res = validateSourceUrl('https://apps.apple.com/gb/app/spotify/id324684580');
    assert.equal(res.isValid, true);
    assert.equal(res.platform, 'app_store');
    assert.equal(res.externalIdentifier, '324684580');
    assert.equal(res.location, 'GB');
  });

  await test('flags Google Maps and Trustpilot as authorization_required', () => {
    const gm = validateSourceUrl('https://www.google.com/maps/place/Example');
    const tp = validateSourceUrl('https://www.trustpilot.com/review/example.com');
    assert.equal(gm.suggestedStatus, 'authorization_required');
    assert.equal(tp.suggestedStatus, 'authorization_required');
  });

  await test('flags Amazon as unsupported (manual import only)', () => {
    const amz = validateSourceUrl('https://www.amazon.com/dp/B08N5WRWNW');
    assert.equal(amz.suggestedStatus, 'unsupported');
    assert.equal(amz.capabilities.canCollectAutomatically, false);
    assert.equal(detectPlatformFromUrl('https://example.org/reviews'), 'web');
  });

  // 2. Discovery engine
  const project: ResearchProject = {
    id: 'proj-test-1',
    name: 'Test Research',
    businessName: 'Acme Coffee',
    website: 'https://www.acmecoffee.com',
    geography: 'Dubai',
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  };

  await test('generates discovery candidates requiring approval', () => {
    const results = generateDiscoveryCandidates(project);
    assert.ok(results.length >= 4);
    assert.ok(results.every((r) => r.status === 'discovered'));
    assert.ok(results.some((r) => r.url.includes('acmecoffee.com')));
  });

  // 3. Field mapping & SHA-256 deduplication
  await test('auto-maps standard and fallback headers', () => {
    const mapping = autoMapHeaders(['Review ID', 'author', 'rating', 'date', 'comment_text']);
    assert.equal(mapping.reviewText, 'comment_text');
    assert.equal(mapping.authorName, 'author');
    assert.equal(mapping.rating, 'rating');
    assert.equal(mapping.reviewDate, 'date');
  });

  await test('produces deterministic SHA-256 fingerprints', async () => {
    const norm = normalizeReviewTextForDedupe('  Great App!! Very fast... ');
    assert.equal(norm, 'great app very fast');
    const h1 = await sha256Fingerprint(`gp:${norm}`);
    const h2 = await sha256Fingerprint(`gp:${norm}`);
    assert.equal(h1, h2);
  });

  // 4. Optional local analysis
  const sampleReviews: ReviewRecord[] = [
    {
      id: 'rev-1',
      projectId: project.id,
      sourceId: 'src-1',
      platform: 'google_play',
      reviewText: 'Love this app, super fast and easy to use!',
      rating: 5,
      authorName: 'Sara',
      collectedAt: '2026-12-26T00:00:00.000Z',
      isDuplicate: false,
      metadata: {},
    },
    {
      id: 'rev-2',
      projectId: project.id,
      sourceId: 'src-1',
      platform: 'google_play',
      reviewText: 'App crashes every time I open billing and support is slow.',
      rating: 1,
      authorName: 'Omar',
      collectedAt: '2026-12-26T00:00:00.000Z',
      isDuplicate: false,
      metadata: {},
    },
  ];

  await test('local analyzer grounds every output in real review IDs', () => {
    const analyses = runOptionalLocalAnalysis(project.id, sampleReviews);
    assert.ok(analyses.length >= 2);
    const validIds = new Set(sampleReviews.map((r) => r.id));
    for (const a of analyses) {
      assert.ok(a.supportingReviewIds.length > 0);
      for (const id of a.supportingReviewIds) {
        assert.ok(validIds.has(id), `Unexpected supporting review id: ${id}`);
      }
    }
  });

  // 5. Exporters (CSV, JSON, Markdown)
  const sampleSources: ReviewSource[] = [
    {
      id: 'src-1',
      projectId: project.id,
      platform: 'google_play',
      businessName: 'Acme Coffee',
      url: 'https://play.google.com/store/apps/details?id=com.acme.coffee',
      collectionMethod: 'public_feed',
      accessRequirements: [],
      capabilities: {
        canValidateUrl: true,
        canPreviewMetadata: true,
        canCollectAutomatically: true,
        supportsPagination: false,
        supportsDateFilter: false,
        coverageNote: 'Up to 100 recent reviews.',
      },
      status: 'completed',
      metadata: {},
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
    },
  ];

  await test('exports valid CSV, JSON, and Markdown branded as Trace', () => {
    const csv = buildCsvExport(sampleReviews, new Map<string, ReviewAnalysis>());
    assert.ok(csv.startsWith('id,platform,business_name'));
    assert.ok(csv.includes('Love this app, super fast and easy to use!'));

    const json = buildJsonExport({
      projectName: project.name,
      businessName: project.businessName,
      scope: 'all_reviews',
      exportedAt: '2026-12-26T00:00:00.000Z',
      sources: sampleSources,
      reviews: sampleReviews,
      analyses: [],
      coverageLimitations: ['Up to 100 recent reviews.'],
    });
    const parsed = JSON.parse(json);
    assert.equal(parsed.meta.generator, 'Trace');
    assert.equal(parsed.reviews.length, 2);

    const md = buildMarkdownExport({
      projectName: project.name,
      businessName: project.businessName,
      scope: 'all_reviews',
      sources: sampleSources,
      reviews: sampleReviews,
      analyses: [],
      coverageLimitations: ['Up to 100 recent reviews.'],
    });
    assert.ok(md.includes('# Trace Research Dataset'));
    assert.ok(md.includes('Up to 100 recent reviews.'));
  });

  console.log(`\nAll ${passed} Trace unit tests passed.`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
