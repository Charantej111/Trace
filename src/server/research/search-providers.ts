// Modular Search & Extraction Provider Abstraction
// Default preference: Firecrawl -> Exa (optional) -> Tavily (optional) -> public APIs only.
// Server-side only: API keys are read strictly from process.env (never VITE_*).

import { ExtractedPage, SearchHit, SearchProvider } from './types';
import { extractDomain, fetchWithRetry, validateSafeExternalUrl } from './security';

export class FirecrawlProvider implements SearchProvider {
  public id = 'firecrawl' as const;

  public isConfigured(): boolean {
    return Boolean(process.env.FIRECRAWL_API_KEY?.trim());
  }

  public async search(query: string, limit = 6): Promise<SearchHit[]> {
    const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
    if (!apiKey) return [];

    const res = await fetchWithRetry('https://api.firecrawl.dev/v1/search', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, limit }),
      timeoutMs: 15_000,
    });

    if (!res.ok) {
      throw new Error(`Firecrawl search failed (HTTP ${res.status})`);
    }

    const json = await res.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    return rows
      .filter((r: Record<string, unknown>) => typeof r.url === 'string' && validateSafeExternalUrl(r.url).allowed)
      .map((r: Record<string, unknown>) => ({
        url: String(r.url),
        title: String(r.title || r.url),
        snippet: r.description ? String(r.description) : r.markdown ? String(r.markdown).slice(0, 280) : undefined,
        domain: extractDomain(String(r.url)),
        provider: 'firecrawl' as const,
      }));
  }

  public async extract(url: string): Promise<ExtractedPage | null> {
    const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
    if (!apiKey) return null;
    const check = validateSafeExternalUrl(url);
    if (!check.allowed || !check.normalizedUrl) return null;

    const res = await fetchWithRetry('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: check.normalizedUrl,
        formats: ['markdown'],
        onlyMainContent: true,
      }),
      timeoutMs: 20_000,
    });

    if (!res.ok) return null;
    const json = await res.json();
    const data = json?.data;
    if (!data?.markdown) return null;

    return {
      url: check.normalizedUrl,
      title: data.metadata?.title ? String(data.metadata.title) : undefined,
      markdown: String(data.markdown).slice(0, 12_000),
      metadata: data.metadata || {},
      provider: 'firecrawl',
    };
  }
}

export class ExaProvider implements SearchProvider {
  public id = 'exa' as const;

  public isConfigured(): boolean {
    return Boolean(process.env.EXA_API_KEY?.trim());
  }

  public async search(query: string, limit = 6): Promise<SearchHit[]> {
    const apiKey = process.env.EXA_API_KEY?.trim();
    if (!apiKey) return [];

    const res = await fetchWithRetry('https://api.exa.ai/search', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        numResults: limit,
        type: 'auto',
        contents: { text: { maxCharacters: 1200 } },
      }),
      timeoutMs: 15_000,
    });

    if (!res.ok) {
      throw new Error(`Exa search failed (HTTP ${res.status})`);
    }

    const json = await res.json();
    const rows = Array.isArray(json?.results) ? json.results : [];
    return rows
      .filter((r: Record<string, unknown>) => typeof r.url === 'string' && validateSafeExternalUrl(r.url).allowed)
      .map((r: Record<string, unknown>) => ({
        url: String(r.url),
        title: String(r.title || r.url),
        snippet: r.text ? String(r.text).slice(0, 280) : undefined,
        domain: extractDomain(String(r.url)),
        provider: 'exa' as const,
      }));
  }
}

export class TavilyProvider implements SearchProvider {
  public id = 'tavily' as const;

  public isConfigured(): boolean {
    return Boolean(process.env.TAVILY_API_KEY?.trim());
  }

  public async search(query: string, limit = 6): Promise<SearchHit[]> {
    const apiKey = process.env.TAVILY_API_KEY?.trim();
    if (!apiKey) return [];

    const res = await fetchWithRetry('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey, query, max_results: limit, search_depth: 'basic' }),
      timeoutMs: 15_000,
    });

    if (!res.ok) {
      throw new Error(`Tavily search failed (HTTP ${res.status})`);
    }

    const json = await res.json();
    const rows = Array.isArray(json?.results) ? json.results : [];
    return rows
      .filter((r: Record<string, unknown>) => typeof r.url === 'string' && validateSafeExternalUrl(r.url).allowed)
      .map((r: Record<string, unknown>) => ({
        url: String(r.url),
        title: String(r.title || r.url),
        snippet: r.content ? String(r.content).slice(0, 280) : undefined,
        domain: extractDomain(String(r.url)),
        provider: 'tavily' as const,
      }));
  }
}

export function getConfiguredSearchProviders(): SearchProvider[] {
  const rawPreferred = (process.env.SEARCH_PROVIDER || 'firecrawl').toLowerCase().trim();
  const preferred = rawPreferred.replace(/_api_key$/, '');
  const map: Record<string, SearchProvider> = {
    firecrawl: new FirecrawlProvider(),
    exa: new ExaProvider(),
    tavily: new TavilyProvider(),
  };

  const ordered = [
    map[preferred],
    map.firecrawl,
    map.exa,
    map.tavily,
  ].filter((p): p is SearchProvider => Boolean(p));

  const seen = new Set<string>();
  return ordered.filter((p) => {
    if (seen.has(p.id) || !p.isConfigured()) return false;
    seen.add(p.id);
    return true;
  });
}

export function getActiveSearchProvider(): SearchProvider | null {
  return getConfiguredSearchProviders()[0] || null;
}
