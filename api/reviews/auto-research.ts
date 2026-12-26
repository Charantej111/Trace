import { runAutoResearch } from '../../src/server/auto-research-service';
import { applyCorsAndSecurityHeaders, checkRateLimit, verifyOptionalAuth } from './_guard';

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

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  applyCorsAndSecurityHeaders(req, res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      status: 'METHOD_NOT_ALLOWED',
      message: 'Only POST requests are supported on this endpoint.',
    });
  }

  if (!checkRateLimit(req, res)) return;
  if (!(await verifyOptionalAuth(req, res))) return;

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

  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) {
    return res.status(400).json({ status: 'INVALID_QUERY', message: 'Missing "query" in request body.' });
  }

  try {
    const result = await runAutoResearch(query, {
      limitPerSource: Number(body.limitPerSource) || 50,
      country: typeof body.country === 'string' ? body.country : 'us',
    });
    return res.status(200).json(result);
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({
      status: 'AUTO_RESEARCH_ERROR',
      message: error.message || 'Auto-research failed.',
    });
  }
}
