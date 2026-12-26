import { runAutonomousResearch } from '../../src/server/research/orchestrator';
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

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  applyCorsAndSecurityHeaders(req, res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'METHOD_NOT_ALLOWED', message: 'Only POST is supported.' });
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

  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  if (!subject) {
    return res.status(400).json({ status: 'INVALID_INPUT', message: 'Research "subject" is required.' });
  }

  try {
    const result = await runAutonomousResearch(
      {
        subject,
        companyName: typeof body.companyName === 'string' ? body.companyName : undefined,
        websiteUrl: typeof body.websiteUrl === 'string' ? body.websiteUrl : undefined,
        appStoreUrl: typeof body.appStoreUrl === 'string' ? body.appStoreUrl : undefined,
        playStoreUrl: typeof body.playStoreUrl === 'string' ? body.playStoreUrl : undefined,
        additionalUrls: Array.isArray(body.additionalUrls) ? (body.additionalUrls as string[]) : undefined,
        researchObjective: typeof body.researchObjective === 'string' ? body.researchObjective : undefined,
        country: typeof body.country === 'string' ? body.country : 'us',
        budget: body.budget && typeof body.budget === 'object' ? (body.budget as Record<string, number>) : undefined,
      },
      {
        projectId: typeof body.projectId === 'string' ? body.projectId : 'adhoc',
      }
    );
    return res.status(200).json(result);
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({
      status: 'RESEARCH_FAILED',
      message: error.message || 'Autonomous research run failed.',
    });
  }
}
