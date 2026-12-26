import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

function reviewApiPlugin(): Plugin {
  return {
    name: 'trace-review-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const reqUrl = req.url || '';
        if (
          !reqUrl.startsWith('/api/reviews/') &&
          !reqUrl.startsWith('/api/research/') &&
          !reqUrl.startsWith('/api/ai/')
        ) {
          return next();
        }

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        try {
          const parsedUrl = new URL(reqUrl, 'http://localhost');
          const pathname = parsedUrl.pathname;

          // Dynamically import ReviewService to ensure full TypeScript module resolution
          const { ReviewService } = await import('./src/server/review-service');

          // 1. GET /api/reviews/preview?url=...&platform=...
          if (pathname === '/api/reviews/preview' && req.method === 'GET') {
            const url = parsedUrl.searchParams.get('url') || '';
            const platform = (parsedUrl.searchParams.get('platform') as 'google_play' | 'app_store') || undefined;

            if (!url) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ status: 'INVALID_URL', message: 'Missing "url" query parameter.' }));
              return;
            }

            try {
              const preview = await ReviewService.getAppPreview(url, platform);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(preview));
            } catch (err: unknown) {
              const error = err as Error;
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ status: 'APP_NOT_FOUND', message: error.message }));
            }
            return;
          }

          // 2. POST /api/reviews/fetch
          if (pathname === '/api/reviews/fetch' && req.method === 'POST') {
            let bodyStr = '';
            req.on('data', chunk => {
              bodyStr += chunk;
            });

            req.on('end', async () => {
              try {
                const body = JSON.parse(bodyStr || '{}');
                const { url, platform, limit = 50 } = body;

                if (!url) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ status: 'INVALID_URL', message: 'Missing "url" in request body.' }));
                  return;
                }

                const result = await ReviewService.fetchReviews(url, platform, Number(limit) || 50);
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(result));
              } catch (err: unknown) {
                const error = err as Error;
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ status: 'FETCH_ERROR', message: error.message }));
              }
            });
            return;
          }

          // 3. POST /api/reviews/auto-research
          if (pathname === '/api/reviews/auto-research' && req.method === 'POST') {
            let bodyStr = '';
            req.on('data', chunk => {
              bodyStr += chunk;
            });

            req.on('end', async () => {
              try {
                const body = JSON.parse(bodyStr || '{}');
                const { query, limitPerSource = 50, country = 'us' } = body;

                if (!query || typeof query !== 'string' || !query.trim()) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ status: 'INVALID_QUERY', message: 'Missing "query" in request body.' }));
                  return;
                }

                const { runAutoResearch } = await import('./src/server/auto-research-service');
                const result = await runAutoResearch(query.trim(), {
                  limitPerSource: Number(limitPerSource) || 50,
                  country: typeof country === 'string' ? country : 'us',
                });
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(result));
              } catch (err: unknown) {
                const error = err as Error;
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ status: 'AUTO_RESEARCH_ERROR', message: error.message }));
              }
            });
            return;
          }

          // 4. POST /api/research/run
          if (pathname === '/api/research/run' && req.method === 'POST') {
            let bodyStr = '';
            req.on('data', chunk => {
              bodyStr += chunk;
            });

            req.on('end', async () => {
              try {
                const body = JSON.parse(bodyStr || '{}');
                const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
                if (!subject) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ status: 'INVALID_INPUT', message: 'Research "subject" is required.' }));
                  return;
                }

                const { runAutonomousResearch } = await import('./src/server/research/orchestrator');
                const result = await runAutonomousResearch(
                  {
                    subject,
                    companyName: typeof body.companyName === 'string' ? body.companyName : undefined,
                    websiteUrl: typeof body.websiteUrl === 'string' ? body.websiteUrl : undefined,
                    appStoreUrl: typeof body.appStoreUrl === 'string' ? body.appStoreUrl : undefined,
                    playStoreUrl: typeof body.playStoreUrl === 'string' ? body.playStoreUrl : undefined,
                    additionalUrls: Array.isArray(body.additionalUrls) ? body.additionalUrls : undefined,
                    researchObjective: typeof body.researchObjective === 'string' ? body.researchObjective : undefined,
                    country: typeof body.country === 'string' ? body.country : 'us',
                    budget: body.budget && typeof body.budget === 'object' ? body.budget : undefined,
                  },
                  {
                    projectId: typeof body.projectId === 'string' ? body.projectId : 'adhoc',
                  }
                );
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(result));
              } catch (err: unknown) {
                const error = err as Error;
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ status: 'RESEARCH_FAILED', message: error.message }));
              }
            });
            return;
          }

          // 5. POST /api/ai/analyze
          if (pathname === '/api/ai/analyze' && req.method === 'POST') {
            let bodyStr = '';
            req.on('data', chunk => {
              bodyStr += chunk;
            });

            req.on('end', async () => {
              try {
                const { default: analyzeHandler } = await import('./api/ai/analyze');
                const parsedBody = JSON.parse(bodyStr || '{}');
                await analyzeHandler(
                  { method: 'POST', body: parsedBody, headers: req.headers },
                  {
                    status(code: number) {
                      res.statusCode = code;
                      return this;
                    },
                    setHeader(name: string, value: string) {
                      res.setHeader(name, value);
                      return this;
                    },
                    json(data: unknown) {
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify(data));
                    },
                    end(data?: unknown) {
                      res.end(data as string | undefined);
                    },
                  }
                );
              } catch (err: unknown) {
                const error = err as Error;
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ status: 'ANALYSIS_ERROR', message: error.message }));
              }
            });
            return;
          }

          next();
        } catch (serverErr: unknown) {
          const error = serverErr as Error;
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ status: 'SERVER_ERROR', message: error.message }));
        }
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load server-only env vars (EXA_API_KEY, FIRECRAWL_API_KEY, TAVILY_API_KEY, GEMINI_API_KEY)
  // into Node process.env for local API middleware ONLY. They are NOT exposed to the browser bundle.
  const loaded = loadEnv(mode, process.cwd(), '');
  for (const key of [
    'SEARCH_PROVIDER',
    'EXA_API_KEY',
    'FIRECRAWL_API_KEY',
    'TAVILY_API_KEY',
    'GEMINI_API_KEY',
    'GEMINI_MODEL',
    'GEMINI_CLASSIFY_MODEL',
    'GEMINI_SYNTHESIS_MODEL',
  ]) {
    if (loaded[key] && !process.env[key]) {
      process.env[key] = loaded[key];
    }
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      reviewApiPlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    envPrefix: ['VITE_'],
    server: {
      open: true,
    },
  };
});
