import { applyCorsAndSecurityHeaders, checkRateLimit, verifyOptionalAuth } from '../reviews/_guard';

interface VercelApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelApiResponse {
  status: (code: number) => VercelApiResponse;
  setHeader: (name: string, value: string) => VercelApiResponse;
  json: (data: unknown) => void;
  end: (data?: unknown) => void;
}

interface AnalyzeInputReview {
  id: string;
  platform: string;
  rating?: number;
  text: string;
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  applyCorsAndSecurityHeaders(req, res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'METHOD_NOT_ALLOWED', message: 'Only POST is supported.' });
  }
  if (!checkRateLimit(req, res)) return;
  if (!(await verifyOptionalAuth(req, res))) return;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      status: 'AI_NOT_CONFIGURED',
      message: 'GEMINI_API_KEY is not configured on the server. Using built-in local analyzer instead.',
    });
  }

  let body: Record<string, unknown> = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body);
    } catch {
      return res.status(400).json({ status: 'INVALID_JSON', message: 'Invalid JSON body.' });
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body as Record<string, unknown>;
  }

  const reviews = Array.isArray(body.reviews) ? (body.reviews as AnalyzeInputReview[]).slice(0, 80) : [];
  if (reviews.length === 0) {
    return res.status(400).json({ status: 'EMPTY_REVIEWS', message: 'No reviews provided for analysis.' });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const compact = reviews
    .map((r) => `[${r.id}] (${r.platform}${r.rating !== undefined ? `, ${r.rating}/5` : ''}) ${r.text.slice(0, 350)}`)
    .join('\n');

  const prompt = `You are a neutral customer research analyst. Analyze ONLY the real customer reviews below.
Never invent quotes, statistics, or review IDs. Every theme MUST cite exact review IDs from the input brackets [id].

Return strict JSON with this exact shape:
{
  "executiveSummary": "2-3 sentence factual overview of what customers praise and complain about",
  "themes": [
    {
      "label": "Short theme title",
      "sentiment": "positive" | "negative" | "mixed" | "neutral",
      "summary": "1 sentence factual summary grounded in the cited reviews",
      "supportingReviewIds": ["id1", "id2"]
    }
  ],
  "topComplaints": [
    { "label": "Short complaint title", "summary": "1 sentence summary", "supportingReviewIds": ["id1"] }
  ],
  "topPraises": [
    { "label": "Short praise title", "summary": "1 sentence summary", "supportingReviewIds": ["id1"] }
  ]
}

Reviews:
${compact}`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({
        status: 'GEMINI_ERROR',
        message: `Gemini API returned HTTP ${response.status}: ${errText.slice(0, 200)}`,
      });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    return res.status(200).json({
      provider: 'gemini',
      model,
      ...parsed,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({
      status: 'ANALYSIS_ERROR',
      message: error.message || 'Failed to analyze reviews with Gemini.',
    });
  }
}
