import { sendSSE } from '../lib/utils.js';
import { performWebSearch } from '../lib/webSearch.js';
import { executeCascadeSearch } from '../lib/aiProviders.js';

function readBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch (e) {
      return Promise.reject(e);
    }
  }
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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'Method not allowed' }));
  }

  try {
    const body = await readBody(req);
    const {
      query = '',
      mode = 'general',
      clientKeys = {},
      customPriority = null
    } = body;

    if (!query || typeof query !== 'string' || !query.trim()) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ error: 'Query parameter is required' }));
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });

    sendSSE(res, 'status', { stage: 'searching', message: 'Harvesting cosmic search telemetry & web sources...' });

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

    const effectiveKeys = {
      GROQ_API_KEY: clientKeys.GROQ_API_KEY || process.env.GROQ_API_KEY || '',
      OPENROUTER_API_KEY: clientKeys.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY || '',
      GEMINI_API_KEY: clientKeys.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '',
      HUGGINGFACE_API_KEY: clientKeys.HUGGINGFACE_API_KEY || process.env.HUGGINGFACE_API_KEY || '',
      OLLAMA_URL: clientKeys.OLLAMA_URL || process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat'
    };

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

    const words = result.content.split(' ');
    const chunkSize = 4;
    for (let i = 0; i < words.length; i += chunkSize) {
      if (res.writableEnded || res.destroyed) break;
      const slice = words.slice(i, i + chunkSize).join(' ') + (i + chunkSize < words.length ? ' ' : '');
      sendSSE(res, 'token', { text: slice });
      if (i % (chunkSize * 3) === 0) {
        await new Promise(r => setTimeout(r, 12));
      }
    }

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
