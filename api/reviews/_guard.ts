// Shared security guard for Vercel serverless review endpoints:
// - Restricts CORS origin (configurable via ALLOWED_ORIGIN)
// - Lightweight per-IP sliding-window rate limit
// - Optional Supabase JWT check when SUPABASE_URL + SUPABASE_ANON_KEY are configured

interface GuardRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface GuardResponse {
  status: (code: number) => GuardResponse;
  setHeader: (name: string, value: string) => GuardResponse;
  json: (data: unknown) => void;
  end: (data?: unknown) => void;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const requestLog = new Map<string, number[]>();

function getHeader(req: GuardRequest, name: string): string {
  const raw = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(raw) ? raw[0] || '' : raw || '';
}

function getClientIp(req: GuardRequest): string {
  const forwarded = getHeader(req, 'x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return getHeader(req, 'x-real-ip') || 'unknown';
}

export function applyCorsAndSecurityHeaders(req: GuardRequest, res: GuardResponse, methods: string) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || getHeader(req, 'origin') || '';
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function checkRateLimit(req: GuardRequest, res: GuardResponse): boolean {
  const ip = getClientIp(req);
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({
      status: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a minute before trying again.',
    });
    return false;
  }

  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return true;
}

export async function verifyOptionalAuth(req: GuardRequest, res: GuardResponse): Promise<boolean> {
  const requireAuth = process.env.REQUIRE_API_AUTH === 'true';
  const authHeader = getHeader(req, 'authorization');

  if (!requireAuth && !authHeader) {
    return true;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (requireAuth) {
      res.status(503).json({
        status: 'AUTH_NOT_CONFIGURED',
        message: 'Server authentication is required but Supabase environment variables are missing.',
      });
      return false;
    }
    return true;
  }

  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      status: 'UNAUTHORIZED',
      message: 'Missing or invalid Authorization Bearer token.',
    });
    return false;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const check = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
    });
    if (!check.ok) {
      res.status(401).json({
        status: 'UNAUTHORIZED',
        message: 'Invalid or expired session token.',
      });
      return false;
    }
    return true;
  } catch {
    res.status(502).json({
      status: 'AUTH_ERROR',
      message: 'Unable to verify session token.',
    });
    return false;
  }
}
