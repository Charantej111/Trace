import { CanonicalImportField, ImportFieldMapping } from '../types';

export const IMPORT_FIELD_LABELS: Record<CanonicalImportField, { label: string; required?: boolean }> = {
  reviewText: { label: 'Review Text', required: true },
  reviewTitle: { label: 'Review Title' },
  rating: { label: 'Rating (0–5)' },
  authorName: { label: 'Author Name' },
  reviewDate: { label: 'Review Date' },
  platform: { label: 'Platform' },
  businessName: { label: 'Business / Product Name' },
  location: { label: 'Location / Country' },
  language: { label: 'Language' },
  externalId: { label: 'External Review ID' },
  originalUrl: { label: 'Original Review URL' },
};

const FIELD_PATTERNS: Record<CanonicalImportField, RegExp> = {
  reviewText: /^(review|review_text|text|feedback|comment|comment_text|message|body|content|verbatim|quote|description)$/i,
  reviewTitle: /^(title|review_title|headline|subject|summary)$/i,
  rating: /^(rating|stars|score|star_rating|csat|nps)$/i,
  authorName: /^(author|author_name|user|user_name|username|customer|customer_name|reviewer|name)$/i,
  reviewDate: /^(date|review_date|created_at|timestamp|submitted_at|updated|posted_at|datetime|time)$/i,
  platform: /^(platform|source|channel|store|site)$/i,
  businessName: /^(business|business_name|product|product_name|app|app_name|company|merchant)$/i,
  location: /^(location|country|region|city|storefront|locale|branch)$/i,
  language: /^(language|lang)$/i,
  externalId: /^(id|external_id|review_id|feedback_id|uuid|ref)$/i,
  originalUrl: /^(url|original_url|review_url|link|source_url|permalink)$/i,
};

export function createEmptyMapping(): ImportFieldMapping {
  return {
    reviewText: null,
    reviewTitle: null,
    rating: null,
    authorName: null,
    reviewDate: null,
    platform: null,
    businessName: null,
    location: null,
    language: null,
    externalId: null,
    originalUrl: null,
  };
}

export function autoMapHeaders(
  headers: string[],
  sampleRows: Record<string, unknown>[] = []
): ImportFieldMapping {
  const mapping = createEmptyMapping();
  const used = new Set<string>();

  (Object.keys(FIELD_PATTERNS) as CanonicalImportField[]).forEach((field) => {
    const regex = FIELD_PATTERNS[field];
    const match = headers.find((h) => !used.has(h) && regex.test(h.trim()));
    if (match) {
      mapping[field] = match;
      used.add(match);
    }
  });

  // Fallback for reviewText: pick longest average text column
  if (!mapping.reviewText && sampleRows.length > 0) {
    let bestHeader: string | null = null;
    let bestAvg = 20;
    for (const h of headers) {
      if (used.has(h)) continue;
      const avg =
        sampleRows.slice(0, 15).reduce((sum, r) => sum + String(r[h] ?? '').length, 0) /
        Math.min(15, sampleRows.length);
      if (avg > bestAvg) {
        bestAvg = avg;
        bestHeader = h;
      }
    }
    if (bestHeader) {
      mapping.reviewText = bestHeader;
    }
  }

  return mapping;
}

export async function sha256Fingerprint(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return `sha256-${hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)}`;
  }
  // Fallback deterministic hash for environments without subtle crypto
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `h-${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function normalizeReviewTextForDedupe(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ');
}
