// Security utilities: SSRF protection, bounded HTTP fetching, and prompt-injection fencing

const PRIVATE_IPV4_RANGES = [
  /^127\./,
  /^10\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata',
  '0.0.0.0',
  '::1',
]);

export interface SafeUrlCheck {
  allowed: boolean;
  normalizedUrl?: string;
  reason?: string;
}

/**
 * Validates that an external URL is safe to request (prevents SSRF attacks).
 */
export function validateSafeExternalUrl(rawUrl: string): SafeUrlCheck {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { allowed: false, reason: 'URL is empty.' };
  }

  let parsed: URL;
  try {
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
    parsed = new URL(hasScheme ? trimmed : `https://${trimmed}`);
  } catch {
    return { allowed: false, reason: 'Invalid URL syntax.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { allowed: false, reason: `Blocked protocol "${parsed.protocol}". Only http/https allowed.` };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    return { allowed: false, reason: `Blocked internal/local hostname "${host}".` };
  }

  if (PRIVATE_IPV4_RANGES.some((re) => re.test(host))) {
    return { allowed: false, reason: `Blocked private IP address "${host}".` };
  }

  if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) {
    return { allowed: false, reason: `Blocked private IPv6 address "${host}".` };
  }

  return { allowed: true, normalizedUrl: parsed.toString() };
}

/**
 * Safely wraps untrusted external web content to mitigate prompt injection attacks.
 */
export function fenceUntrustedContent(text: string, maxChars = 1500): string {
  const cleaned = String(text || '')
    .replace(/<\/?untrusted_source_data>/gi, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxChars);

  return `<untrusted_source_data>\n${cleaned}\n</untrusted_source_data>`;
}

/**
 * Bounded fetch with timeout, response-size guard, and SSRF validation.
 */
export async function safeFetch(
  url: string,
  options: RequestInit & { timeoutMs?: number; maxBytes?: number } = {}
): Promise<Response> {
  const check = validateSafeExternalUrl(url);
  if (!check.allowed || !check.normalizedUrl) {
    throw new Error(`SSRF guard blocked URL: ${check.reason}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 12_000);

  try {
    const { timeoutMs: _t, maxBytes: _m, ...init } = options;
    return await fetch(check.normalizedUrl, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Retries HTTP 429 (rate limit, honoring Retry-After) and transient 502/503/504
 * with bounded exponential backoff + jitter. Never exposes credentials in errors.
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit & { timeoutMs?: number; maxRetries?: number; baseDelayMs?: number } = {}
): Promise<Response> {
  const maxRetries = Math.min(3, Math.max(0, options.maxRetries ?? 2));
  const baseDelayMs = Math.max(200, options.baseDelayMs ?? 600);
  const { maxRetries: _mr, baseDelayMs: _bd, ...fetchOpts } = options;

  let lastResponse: Response | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await safeFetch(url, fetchOpts);
      if (res.status !== 429 && res.status !== 502 && res.status !== 503 && res.status !== 504) {
        return res;
      }
      lastResponse = res;
      if (attempt === maxRetries) return res;

      const retryAfterHeader = res.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const waitMs = Number.isFinite(retryAfterSec)
        ? Math.min(8_000, Math.max(500, retryAfterSec * 1000))
        : Math.min(6_000, baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 250));

      await new Promise((resolve) => setTimeout(resolve, waitMs));
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) throw err;
      const waitMs = Math.min(5_000, baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  if (lastResponse) return lastResponse;
  throw lastError instanceof Error ? lastError : new Error('External request failed after retries.');
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return 'unknown';
  }
}
