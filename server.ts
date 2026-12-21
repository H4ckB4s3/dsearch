import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEMO_WEBSITES } from './src/server/db/seedData.ts';
import { DemoHandshakeResolver } from './src/server/resolver.ts';
import {
  executeSearch,
  getIndexCounts,
  getProfileByDomain,
  getSuggestions,
} from './src/server/searchEngine.ts';
import type {
  ConnectionFilter,
  ContentTypeFilter,
  DomainScope,
  ServiceStatusResponse,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const resolver = new DemoHandshakeResolver(DEMO_WEBSITES);

// Lightweight in-memory search log (capped, no PII stored)
interface SearchLogEntry {
  query: string;
  resultCount: number;
  selectedResult: string | null;
  timestamp: string;
}
const searchLogs: SearchLogEntry[] = [];
const MAX_LOGS = 200;

function parseScope(value: unknown): DomainScope {
  if (value === 'sld' || value === 'both' || value === 'tld') return value;
  return 'tld';
}

function parseContentType(value: unknown): ContentTypeFilter {
  if (value === 'websites' || value === 'profiles' || value === 'all') return value;
  return 'all';
}

function parseConnection(value: unknown): ConnectionFilter {
  if (value === 'dnssec' || value === 'all') return value;
  return 'all';
}

function parseLanguage(value: unknown): string {
  if (typeof value === 'string' && /^[a-zA-Z]{2}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return 'EN';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Health & index transparency endpoint
  app.get('/api/status', (_req, res) => {
    const counts = getIndexCounts();
    const payload: ServiceStatusResponse = {
      mode: 'demo',
      indexVersion: '2026-12-20',
      resolverAdapter: resolver.name,
      totalWebsites: counts.websites,
      totalProfiles: counts.profiles,
      lastSnapshotDate: '2026-12-20',
      storageNotice:
        'Demo mode uses the 17 supplied Handshake records. Schema reference in src/server/db/schema.sql targets PostgreSQL.',
    };
    res.json(payload);
  });

  // Search API
  app.get('/api/search', (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
    const offset = Number.parseInt(String(req.query.offset ?? '0'), 10);
    const limit = Number.parseInt(String(req.query.limit ?? '10'), 10);

    const response = executeSearch({
      query: rawQ,
      domainScope: parseScope(req.query.scope),
      contentType: parseContentType(req.query.contentType),
      connectionType: parseConnection(req.query.connection),
      language: parseLanguage(req.query.lang),
      offset: Number.isNaN(offset) ? 0 : offset,
      limit: Number.isNaN(limit) ? 10 : limit,
    });

    if (rawQ.trim()) {
      searchLogs.push({
        query: rawQ.trim(),
        resultCount: response.total,
        selectedResult: null,
        timestamp: new Date().toISOString(),
      });
      if (searchLogs.length > MAX_LOGS) {
        searchLogs.splice(0, searchLogs.length - MAX_LOGS);
      }
    }

    res.json(response);
  });

  // Autocomplete API
  app.get('/api/suggest', (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const suggestions = getSuggestions({
      query: rawQ,
      domainScope: parseScope(req.query.scope),
      contentType: parseContentType(req.query.contentType),
      connectionType: parseConnection(req.query.connection),
      language: parseLanguage(req.query.lang),
      limit: 7,
    });

    res.json({
      query: rawQ,
      isDemoMode: true,
      suggestions,
    });
  });

  // On-chain profile lookup
  app.get('/api/profile/:domain', (req, res) => {
    const profile = getProfileByDomain(req.params.domain);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.json({
      isDemoMode: true,
      profile,
    });
  });

  // Resolver inspection endpoint
  app.get('/api/resolve/:domain', async (req, res) => {
    const resolved = await resolver.resolveDomain(req.params.domain);
    if (!resolved) {
      res.status(404).json({ error: 'Domain not found in demo snapshot' });
      return;
    }
    res.json({
      isDemoMode: true,
      resolution: resolved,
    });
  });

  // Anonymous click selection logging
  app.post('/api/log', (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.slice(0, 200) : '';
    const selectedResult =
      typeof req.body?.selectedResult === 'string'
        ? req.body.selectedResult.slice(0, 200)
        : null;
    const resultCount = Number.isFinite(Number(req.body?.resultCount))
      ? Number(req.body.resultCount)
      : 0;

    searchLogs.push({
      query,
      resultCount,
      selectedResult,
      timestamp: new Date().toISOString(),
    });
    if (searchLogs.length > MAX_LOGS) {
      searchLogs.splice(0, searchLogs.length - MAX_LOGS);
    }

    res.status(204).end();
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DSEARCH server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DSEARCH server:', err);
  process.exit(1);
});
