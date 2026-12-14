import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fetchLiveIntel } from './api/intel.js';

function liveIntelDevMiddleware() {
  let cache = { data: null, ts: 0 };
  return {
    name: 'live-intel-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/intel', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        try {
          const url = new URL(req.url, 'http://localhost');
          const force = url.searchParams.get('refresh') === '1';
          const fresh = Date.now() - cache.ts < 5 * 60 * 1000;
          const payload = !force && fresh && cache.data ? cache.data : await fetchLiveIntel();
          cache = { data: payload, ts: Date.now() };
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(payload));
        } catch {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ mode: 'fallback', updatedAt: new Date().toISOString(), items: [] }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), liveIntelDevMiddleware()],
});
