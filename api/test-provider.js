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
    const { provider, key, model, url } = await readBody(req);
    const start = Date.now();

    if (provider === 'localSynthesizer') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ success: true, latency: 1, message: 'Local engine ready (guaranteed uptime)' }));
    }

    if (!key && provider !== 'ollama') {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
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

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: testSuccess,
      latency,
      detail: testSuccess ? 'Connected successfully' : detail || 'Connection failed'
    }));
  } catch (err) {
    console.error('[TestProvider Error]', err);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: err.message }));
  }
}
