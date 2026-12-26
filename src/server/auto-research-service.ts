import gplay from 'google-play-scraper';
import { ReviewService } from './review-service';

export interface AutoResearchItem {
  externalId: string;
  platform: 'google_play' | 'app_store' | 'reddit' | 'hacker_news';
  businessName: string;
  reviewTitle?: string;
  reviewText: string;
  rating?: number;
  authorName?: string;
  reviewDate?: string;
  originalUrl: string;
  location?: string;
  rawPayload: Record<string, unknown>;
}

export interface AutoResearchSourceSummary {
  platform: 'google_play' | 'app_store' | 'reddit' | 'hacker_news';
  label: string;
  status: 'completed' | 'empty' | 'failed';
  url?: string;
  collectedCount: number;
  note: string;
}

export interface AutoResearchResult {
  query: string;
  items: AutoResearchItem[];
  sources: AutoResearchSourceSummary[];
  collectedAt: string;
}

export async function runAutoResearch(
  query: string,
  options: { limitPerSource?: number; country?: string } = {}
): Promise<AutoResearchResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Product or business name is required.');
  }

  const limitPerSource = Math.min(200, Math.max(10, Number(options.limitPerSource) || 50));
  const country = (options.country || 'us').toLowerCase();

  const tasks = await Promise.allSettled([
    collectFromGooglePlay(trimmed, limitPerSource),
    collectFromAppStore(trimmed, country, limitPerSource),
    collectFromReddit(trimmed, Math.min(30, limitPerSource)),
    collectFromHackerNews(trimmed, Math.min(30, limitPerSource)),
  ]);

  const items: AutoResearchItem[] = [];
  const sources: AutoResearchSourceSummary[] = [];

  for (const t of tasks) {
    if (t.status === 'fulfilled') {
      items.push(...t.value.items);
      sources.push(t.value.summary);
    }
  }

  return {
    query: trimmed,
    items,
    sources,
    collectedAt: new Date().toISOString(),
  };
}

async function collectFromGooglePlay(
  query: string,
  limit: number
): Promise<{ items: AutoResearchItem[]; summary: AutoResearchSourceSummary }> {
  try {
    const matches = await gplay.search({ term: query, num: 1 });
    if (!Array.isArray(matches) || matches.length === 0) {
      return {
        items: [],
        summary: {
          platform: 'google_play',
          label: 'Google Play Store',
          status: 'empty',
          collectedCount: 0,
          note: `No matching Android app found for "${query}".`,
        },
      };
    }

    const app = matches[0] as { appId?: string; title?: string; url?: string };
    const appId = app.appId;
    if (!appId) {
      return {
        items: [],
        summary: {
          platform: 'google_play',
          label: 'Google Play Store',
          status: 'empty',
          collectedCount: 0,
          note: 'Search did not return an Android package ID.',
        },
      };
    }

    const appUrl = app.url || `https://play.google.com/store/apps/details?id=${appId}`;
    const result = await ReviewService.fetchReviews(appUrl, 'google_play', limit);

    const items: AutoResearchItem[] = result.reviews.map((r) => ({
      externalId: r.id,
      platform: 'google_play',
      businessName: result.appName,
      reviewTitle: r.title,
      reviewText: r.text,
      rating: r.rating,
      authorName: r.author,
      reviewDate: r.date,
      originalUrl: appUrl,
      rawPayload: r as unknown as Record<string, unknown>,
    }));

    return {
      items,
      summary: {
        platform: 'google_play',
        label: `Google Play (${result.appName})`,
        status: items.length > 0 ? 'completed' : 'empty',
        url: appUrl,
        collectedCount: items.length,
        note: `Found "${result.appName}" automatically and collected ${items.length} public reviews.`,
      },
    };
  } catch (err: unknown) {
    const error = err as Error;
    return {
      items: [],
      summary: {
        platform: 'google_play',
        label: 'Google Play Store',
        status: 'failed',
        collectedCount: 0,
        note: error.message || 'Google Play search failed.',
      },
    };
  }
}

async function collectFromAppStore(
  query: string,
  country: string,
  limit: number
): Promise<{ items: AutoResearchItem[]; summary: AutoResearchSourceSummary }> {
  try {
    const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=software&country=${country}&limit=1`;
    const res = await fetch(searchUrl);
    if (!res.ok) {
      throw new Error(`iTunes Search returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const app = data.results?.[0];
    if (!app?.trackId) {
      return {
        items: [],
        summary: {
          platform: 'app_store',
          label: 'Apple App Store',
          status: 'empty',
          collectedCount: 0,
          note: `No matching iOS app found for "${query}".`,
        },
      };
    }

    const appUrl = app.trackViewUrl || `https://apps.apple.com/${country}/app/id${app.trackId}`;
    const result = await ReviewService.fetchReviews(appUrl, 'app_store', limit);

    const items: AutoResearchItem[] = result.reviews.map((r) => ({
      externalId: r.id,
      platform: 'app_store',
      businessName: result.appName,
      reviewTitle: r.title,
      reviewText: r.text,
      rating: r.rating,
      authorName: r.author,
      reviewDate: r.date,
      originalUrl: appUrl,
      location: (r.country || country).toUpperCase(),
      rawPayload: r as unknown as Record<string, unknown>,
    }));

    return {
      items,
      summary: {
        platform: 'app_store',
        label: `App Store (${result.appName})`,
        status: items.length > 0 ? 'completed' : 'empty',
        url: appUrl,
        collectedCount: items.length,
        note: `Found "${result.appName}" automatically and collected ${items.length} public reviews.`,
      },
    };
  } catch (err: unknown) {
    const error = err as Error;
    return {
      items: [],
      summary: {
        platform: 'app_store',
        label: 'Apple App Store',
        status: 'failed',
        collectedCount: 0,
        note: error.message || 'App Store search failed.',
      },
    };
  }
}

async function collectFromReddit(
  query: string,
  limit: number
): Promise<{ items: AutoResearchItem[]; summary: AutoResearchSourceSummary }> {
  try {
    const redditUrl = `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=relevance&limit=${limit}`;
    const res = await fetch(redditUrl, {
      headers: {
        'User-Agent': 'TraceResearchBot/1.0 (customer review research tool)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`Reddit returned HTTP ${res.status} (rate limited or blocked).`);
    }
    const data = await res.json();
    const children = Array.isArray(data?.data?.children) ? data.data.children : [];

    const items: AutoResearchItem[] = [];
    const queryLower = query.toLowerCase();
    for (const child of children) {
      const post = child?.data;
      if (!post) continue;
      const body = String(post.selftext || '').trim();
      const title = String(post.title || '').trim();
      const text = body || title;
      if (!text || text.length < 15) continue;
      if (!`${title} ${body}`.toLowerCase().includes(queryLower)) continue;

      items.push({
        externalId: String(post.id || ''),
        platform: 'reddit',
        businessName: query,
        reviewTitle: title || undefined,
        reviewText: text.slice(0, 2000),
        authorName: post.author ? `u/${post.author}` : undefined,
        reviewDate: typeof post.created_utc === 'number'
          ? new Date(post.created_utc * 1000).toISOString()
          : undefined,
        originalUrl: post.permalink ? `https://www.reddit.com${post.permalink}` : 'https://www.reddit.com',
        location: post.subreddit_name_prefixed || undefined,
        rawPayload: {
          subreddit: post.subreddit_name_prefixed,
          score: post.score,
          numComments: post.num_comments,
        },
      });
    }

    return {
      items,
      summary: {
        platform: 'reddit',
        label: 'Reddit Public Discussions',
        status: items.length > 0 ? 'completed' : 'empty',
        url: `https://www.reddit.com/search/?q=${encodeURIComponent(query)}`,
        collectedCount: items.length,
        note: `Collected ${items.length} public Reddit discussion(s) mentioning "${query}".`,
      },
    };
  } catch (err: unknown) {
    const error = err as Error;
    return {
      items: [],
      summary: {
        platform: 'reddit',
        label: 'Reddit Public Discussions',
        status: 'failed',
        collectedCount: 0,
        note: error.message || 'Reddit public search unavailable.',
      },
    };
  }
}

async function collectFromHackerNews(
  query: string,
  limit: number
): Promise<{ items: AutoResearchItem[]; summary: AutoResearchSourceSummary }> {
  try {
    const quoted = `"${query}"`;
    const hnUrl = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(quoted)}&tags=comment&restrictSearchableAttributes=comment_text&hitsPerPage=${limit}`;
    const res = await fetch(hnUrl);
    if (!res.ok) {
      throw new Error(`Hacker News API returned HTTP ${res.status}`);
    }
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? data.hits : [];
    const queryLower = query.toLowerCase();

    const items: AutoResearchItem[] = [];
    for (const hit of hits) {
      const rawHtml = String(hit.comment_text || '').trim();
      const text = rawHtml
        .replace(/<[^>]+>/g, ' ')
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&gt;/g, '>')
        .replace(/&lt;/g, '<')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text || text.length < 20) continue;
      if (!text.toLowerCase().includes(queryLower)) continue;

      items.push({
        externalId: String(hit.objectID || ''),
        platform: 'hacker_news',
        businessName: query,
        reviewTitle: hit.story_title || undefined,
        reviewText: text.slice(0, 2000),
        authorName: hit.author || undefined,
        reviewDate: hit.created_at || undefined,
        originalUrl: hit.objectID
          ? `https://news.ycombinator.com/item?id=${hit.objectID}`
          : 'https://news.ycombinator.com',
        rawPayload: {
          storyId: hit.story_id,
          storyTitle: hit.story_title,
        },
      });
    }

    return {
      items,
      summary: {
        platform: 'hacker_news',
        label: 'Hacker News Comments',
        status: items.length > 0 ? 'completed' : 'empty',
        url: `https://hn.algolia.com/?q=${encodeURIComponent(query)}`,
        collectedCount: items.length,
        note: `Collected ${items.length} public Hacker News comment(s) mentioning "${query}".`,
      },
    };
  } catch (err: unknown) {
    const error = err as Error;
    return {
      items: [],
      summary: {
        platform: 'hacker_news',
        label: 'Hacker News Comments',
        status: 'failed',
        collectedCount: 0,
        note: error.message || 'Hacker News search failed.',
      },
    };
  }
}
