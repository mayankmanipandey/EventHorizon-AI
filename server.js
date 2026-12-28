import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile, sendSSE } from './lib/utils.js';
import { performWebSearch } from './lib/webSearch.js';
import { executeCascadeSearch, PROVIDER_CATALOG } from './lib/aiProviders.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env configuration
const envConfig = loadEnvFile(path.join(__dirname, '.env'));
const PORT = parseInt(process.env.PORT || envConfig.PORT || '3000', 10);
const HOST = process.env.HOST || envConfig.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

/**
 * Static file server handler
 */
function serveStaticFile(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`500 Server Error: ${err.message}`);
      }
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
}

/**
 * Helper to parse JSON request bodies
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

/**
 * Handle Search Request with Live SSE Streaming & Cascade Failover
 */
async function handleSearchRequest(req, res) {
  try {
    const body = await readJsonBody(req);
    const {
      query = '',
      mode = 'general',
      clientKeys = {},
      customPriority = null
    } = body;

    if (!query || typeof query !== 'string' || !query.trim()) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Query parameter is required' }));
    }

    // Set up Server-Sent Events headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });

    sendSSE(res, 'status', { stage: 'searching', message: 'Harvesting cosmic search telemetry & web sources...' });

    // Step 1: Perform multi-engine live web search
    const searchStartTime = Date.now();
    const sources = await performWebSearch(query.trim(), mode);
    const searchDuration = Date.now() - searchStartTime;

    sendSSE(res, 'sources', {
      sources,
      latency: searchDuration,
      count: sources.length
    });

    sendSSE(res, 'status', {
      stage: 'synthesizing',
      message: 'Engaging multi-model auto-switching cascade engine...'
    });

    // Merge server environment keys with any client-provided keys (client keys take precedence)
    const effectiveKeys = {
      GROQ_API_KEY: clientKeys.GROQ_API_KEY || process.env.GROQ_API_KEY || envConfig.GROQ_API_KEY || '',
      OPENROUTER_API_KEY: clientKeys.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY || envConfig.OPENROUTER_API_KEY || '',
      GEMINI_API_KEY: clientKeys.GEMINI_API_KEY || process.env.GEMINI_API_KEY || envConfig.GEMINI_API_KEY || '',
      HUGGINGFACE_API_KEY: clientKeys.HUGGINGFACE_API_KEY || process.env.HUGGINGFACE_API_KEY || envConfig.HUGGINGFACE_API_KEY || '',
      OLLAMA_URL: clientKeys.OLLAMA_URL || process.env.OLLAMA_URL || envConfig.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat'
    };

    // Step 2: Run Cascade Search Engine with live step reporting
    const result = await executeCascadeSearch({
      query: query.trim(),
      mode,
      sources,
      keys: effectiveKeys,
      customPriority,
      onStep: (stepInfo) => {
        sendSSE(res, 'cascade_step', stepInfo);
      }
    });

    // Stream text in small chunks to simulate responsive fluid typing
    const words = result.content.split(' ');
    const chunkSize = 4;
    for (let i = 0; i < words.length; i += chunkSize) {
      if (res.writableEnded || res.destroyed) break;
      const slice = words.slice(i, i + chunkSize).join(' ') + (i + chunkSize < words.length ? ' ' : '');
      sendSSE(res, 'token', { text: slice });
      // Minor micro-delay for smooth visual streaming experience
      if (i % (chunkSize * 3) === 0) {
        await new Promise(r => setTimeout(r, 12));
      }
    }

    // Step 3: Complete search event
    if (!res.writableEnded && !res.destroyed) {
      sendSSE(res, 'complete', {
        modelUsed: result.modelUsed,
        providerUsed: result.providerUsed,
        latencyMs: result.latencyMs,
        followUps: result.followUps,
        cascadeHistory: result.cascadeHistory
      });
      res.end();
    }
  } catch (err) {
    console.error('[Search Error]', err);
    try {
      if (!res.writableEnded && !res.destroyed) {
        sendSSE(res, 'error', { message: err.message || 'Internal search processing error' });
        res.end();
      }
    } catch {}
  }
}

/**
 * Handle Provider Health & Latency Test
 */
async function handleTestProvider(req, res) {
  try {
    const { provider, key, model, url } = await readJsonBody(req);
    const start = Date.now();

    if (provider === 'localSynthesizer') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: true, latency: 1, message: 'Local engine ready (guaranteed uptime)' }));
    }

    if (!key && provider !== 'ollama') {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ success: false, error: 'API key is required for testing' }));
    }

    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 6000);

    let testSuccess = false;
    let detail = '';

    if (provider === 'groq') {
      const resp = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { 'Authorization': `Bearer ${key}` },
        signal: abort.signal
      });
      testSuccess = resp.ok;
      if (!resp.ok) detail = `HTTP ${resp.status}`;
    } else if (provider === 'openrouter') {
      const resp = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { 'Authorization': `Bearer ${key}` },
        signal: abort.signal
      });
      testSuccess = resp.ok;
      if (!resp.ok) detail = `HTTP ${resp.status}`;
    } else if (provider === 'gemini') {
      const testModel = model || 'gemini-2.0-flash';
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${testModel}?key=${key}`, {
        signal: abort.signal
      });
      testSuccess = resp.ok;
      if (!resp.ok) detail = `HTTP ${resp.status}`;
    } else if (provider === 'huggingface') {
      const resp = await fetch('https://huggingface.co/api/whoami-v2', {
        headers: { 'Authorization': `Bearer ${key}` },
        signal: abort.signal
      });
      testSuccess = resp.ok;
      if (!resp.ok) detail = `HTTP ${resp.status}`;
    } else if (provider === 'ollama') {
      const targetUrl = url || 'http://127.0.0.1:11434/api/tags';
      const resp = await fetch(targetUrl, { signal: abort.signal });
      testSuccess = resp.ok;
      if (!resp.ok) detail = `HTTP ${resp.status}`;
    }

    clearTimeout(timeout);
    const latency = Date.now() - start;

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: testSuccess,
      latency,
      detail: testSuccess ? 'Connected successfully' : detail || 'Connection failed'
    }));
  } catch (err) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: err.message }));
  }
}

// HTTP Server
const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // API Routes
  if (pathname === '/api/search' && req.method === 'POST') {
    return handleSearchRequest(req, res);
  }

  if (pathname === '/api/test-provider' && req.method === 'POST') {
    return handleTestProvider(req, res);
  }

  if (pathname === '/api/config' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({
      hasGroqKey: !!(process.env.GROQ_API_KEY || envConfig.GROQ_API_KEY),
      hasOpenRouterKey: !!(process.env.OPENROUTER_API_KEY || envConfig.OPENROUTER_API_KEY),
      hasGeminiKey: !!(process.env.GEMINI_API_KEY || envConfig.GEMINI_API_KEY),
      hasHfKey: !!(process.env.HUGGINGFACE_API_KEY || envConfig.HUGGINGFACE_API_KEY),
      catalog: PROVIDER_CATALOG
    }));
  }

  // Static Assets from /public directory
  const publicDir = path.join(__dirname, 'public');
  let targetPath = path.join(publicDir, pathname === '/' ? 'index.html' : pathname);

  // Security check: prevent directory traversal
  if (!targetPath.startsWith(publicDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Access denied');
  }

  // If path is a directory, serve index.html inside it
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
    targetPath = path.join(targetPath, 'index.html');
  }

  if (fs.existsSync(targetPath)) {
    return serveStaticFile(req, res, targetPath);
  }

  // Fallback to public/index.html for SPA routing
  const indexPath = path.join(publicDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    return serveStaticFile(req, res, indexPath);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

// Start listener with automatic port fallback if port is in use
function startServer(port) {
  server.listen(port, HOST, () => {
    console.log(`\n🌌 ======================================================== 🌌`);
    console.log(`       EVENT HORIZON AI - COSMIC MULTI-MODEL SEARCH APP      `);
    console.log(`   Running at: http://localhost:${port}/ (and 127.0.0.1:${port})`);
    console.log(`   Themes: 🕳️ Singularity (Black Hole) & ☀️ Solaris (Sun)     `);
    console.log(`   Failover Cascade: Active (100% Zero-Downtime Engine)      `);
    console.log(`🌌 ======================================================== 🌌\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is in use, trying port ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server startup error:', err);
    }
  });
}

startServer(PORT);
