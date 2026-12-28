import { generateAutonomousSynthesis } from './fallbackSynthesizer.js';

export const PROVIDER_CATALOG = {
  groq: {
    id: 'groq',
    name: 'Groq Cloud (Free Tier)',
    defaultModel: 'llama-3.3-70b-versatile',
    fallbackModel: 'llama-3.1-8b-instant',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    type: 'openai-compatible'
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter Free Models',
    defaultModel: 'deepseek/deepseek-r1:free',
    fallbackModel: 'meta-llama/llama-3.3-70b-instruct:free',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    type: 'openai-compatible'
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini Free Tier',
    defaultModel: 'gemini-2.0-flash',
    fallbackModel: 'gemini-1.5-flash',
    type: 'gemini'
  },
  huggingface: {
    id: 'huggingface',
    name: 'Hugging Face Serverless',
    defaultModel: 'meta-llama/Llama-3.2-3B-Instruct',
    fallbackModel: 'mistralai/Mistral-7B-Instruct-v0.3',
    url: 'https://api-inference.huggingface.co/models',
    type: 'hf'
  },
  ollama: {
    id: 'ollama',
    name: 'Local Ollama AI',
    defaultModel: 'llama3.2',
    url: 'http://127.0.0.1:11434/api/chat',
    type: 'ollama'
  },
  localSynthesizer: {
    id: 'localSynthesizer',
    name: 'Local Autonomous Synthesizer',
    defaultModel: 'extractive-v1',
    type: 'local'
  }
};

/**
 * Builds system prompt tailored to user search query and mode
 */
export function buildSystemPrompt(mode = 'general') {
  let modeInstructions = '';
  switch (mode) {
    case 'academic':
      modeInstructions = 'Adopt a scholarly academic tone. Cite empirical findings, method variations, and reference sources precisely with [1], [2].';
      break;
    case 'code':
      modeInstructions = 'Provide clear architectural explanations followed by clean, formatted code blocks with language tags and practical examples.';
      break;
    case 'deep':
      modeInstructions = 'Provide an exhaustive deep-dive research synthesis. Explore nuances, multi-angle perspectives, pros/cons, and implications.';
      break;
    case 'news':
      modeInstructions = 'Synthesize real-time events, current timeline, key actors, and verified updates with utmost precision.';
      break;
    default:
      modeInstructions = 'Provide a fast, highly informative, structured response with bullet points, bold key terms, and citations.';
  }

  return `You are EventHorizon AI, a cosmic multi-model search and research engine.
You synthesize live web search results into comprehensive, accurate, objective answers.
Rules:
1. Ground your answers strictly in the provided Search Context.
2. Use bracketed citation numbers [1], [2] corresponding to the sources provided whenever stating a fact or claim.
3. Structure your answer cleanly using Markdown (headers '###', bullet points, bold text, code blocks if technical).
4. At the very end of your response, output a section named "### Suggested Follow-ups:" containing 3 concise follow-up query suggestions formatted as:
- Follow-up 1
- Follow-up 2
- Follow-up 3
5. ${modeInstructions}`;
}

/**
 * Builds user prompt combining query and ground-truth search context
 */
export function buildUserPrompt(query, sources) {
  let contextBlock = 'Search Context:\n';
  sources.forEach((s, idx) => {
    contextBlock += `[${idx + 1}] Title: ${s.title}\nURL: ${s.url}\nSnippet: ${s.snippet}\n`;
    if (s.deepContent) {
      contextBlock += `Extracted Content: ${s.deepContent.slice(0, 800)}\n`;
    }
    contextBlock += '\n';
  });

  return `${contextBlock}\nUser Question: ${query}\n\nPlease synthesize a comprehensive, cited answer based on the search context above.`;
}

/**
 * Calls OpenAI-compatible API (Groq, OpenRouter)
 */
async function callOpenAICompatible(url, apiKey, model, systemPrompt, userPrompt, signal) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };
  if (url.includes('openrouter')) {
    headers['HTTP-Referer'] = 'https://eventhorizon-ai.local';
    headers['X-Title'] = 'EventHorizon AI';
  }

  const res = await fetch(url, {
    method: 'POST',
    signal,
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 2048
    })
  });

  if (!res.ok) {
    const errorBody = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${errorBody.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty completion received');
  return text;
}

/**
 * Calls Google Gemini REST API
 */
async function callGemini(apiKey, model, systemPrompt, userPrompt, signal) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 2048
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini completion');
  return text;
}

/**
 * Calls Hugging Face Serverless endpoint
 */
async function callHuggingFace(apiKey, model, systemPrompt, userPrompt, signal) {
  const url = `https://api-inference.huggingface.co/models/${model}/v1/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 1500,
      temperature: 0.3
    })
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`HuggingFace HTTP ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

/**
 * Calls Local Ollama instance
 */
async function callOllama(url, model, systemPrompt, userPrompt, signal) {
  const res = await fetch(url, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
  });

  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const data = await res.json();
  return data.message?.content || '';
}

/**
 * Parses out follow-up questions from response markdown if present
 */
export function extractFollowUps(text, query) {
  const followUps = [];
  const match = text.match(/###\s*Suggested Follow-ups:?([\s\S]*)$/i);
  if (match) {
    const lines = match[1].split('\n');
    for (const line of lines) {
      const cleaned = line.replace(/^[\s\-*\d.]+\s*/, '').trim();
      if (cleaned.length > 5 && cleaned.endsWith('?')) {
        followUps.push(cleaned);
      }
    }
  }

  if (followUps.length === 0) {
    followUps.push(
      `What are the practical applications of ${query}?`,
      `How does ${query} compare to competing alternatives?`,
      `What are the common pitfalls or challenges with ${query}?`
    );
  }

  return followUps.slice(0, 4);
}

/**
 * Auto-switching Cascade Orchestrator:
 * Tries each available AI model sequentially. If any model fails (rate limit 429, timeout, missing key),
 * it triggers an immediate cascade switch to the next provider until task is completed.
 */
export async function executeCascadeSearch({
  query,
  mode = 'general',
  sources,
  keys = {},
  customPriority = null,
  onStep = () => {}
}) {
  const systemPrompt = buildSystemPrompt(mode);
  const userPrompt = buildUserPrompt(query, sources);

  // Default priority chain across all available free AI engines
  const defaultChain = [
    { provider: 'groq', model: 'llama-3.3-70b-versatile', key: keys.GROQ_API_KEY },
    { provider: 'groq', model: 'llama-3.1-8b-instant', key: keys.GROQ_API_KEY },
    { provider: 'openrouter', model: 'deepseek/deepseek-r1:free', key: keys.OPENROUTER_API_KEY },
    { provider: 'openrouter', model: 'meta-llama/llama-3.3-70b-instruct:free', key: keys.OPENROUTER_API_KEY },
    { provider: 'gemini', model: 'gemini-2.0-flash', key: keys.GEMINI_API_KEY },
    { provider: 'gemini', model: 'gemini-1.5-flash', key: keys.GEMINI_API_KEY },
    { provider: 'huggingface', model: 'meta-llama/Llama-3.2-3B-Instruct', key: keys.HUGGINGFACE_API_KEY },
    { provider: 'ollama', model: 'llama3.2', url: keys.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat' },
    { provider: 'localSynthesizer', model: 'extractive-v1' } // Guaranteed zero-fail fallback
  ];

  const cascadeChain = customPriority || defaultChain;
  const attempted = [];

  for (let i = 0; i < cascadeChain.length; i++) {
    const item = cascadeChain[i];
    const providerMeta = PROVIDER_CATALOG[item.provider] || { name: item.provider };
    const stepInfo = {
      index: i,
      provider: item.provider,
      providerName: providerMeta.name,
      model: item.model,
      status: 'attempting'
    };

    // If API key is required but missing, skip gracefully to next in cascade
    if (['groq', 'openrouter', 'gemini', 'huggingface'].includes(item.provider) && !item.key) {
      stepInfo.status = 'skipped_no_key';
      stepInfo.reason = 'API Key not configured';
      attempted.push(stepInfo);
      onStep(stepInfo);
      continue;
    }

    onStep(stepInfo);
    const startTime = Date.now();

    // 12-second abort timeout per provider to avoid hanging
    const abortCtrl = new AbortController();
    const timeout = setTimeout(() => abortCtrl.abort(), 12000);

    try {
      let rawText = '';
      if (item.provider === 'groq') {
        rawText = await callOpenAICompatible(
          'https://api.groq.com/openai/v1/chat/completions',
          item.key,
          item.model,
          systemPrompt,
          userPrompt,
          abortCtrl.signal
        );
      } else if (item.provider === 'openrouter') {
        rawText = await callOpenAICompatible(
          'https://openrouter.ai/api/v1/chat/completions',
          item.key,
          item.model,
          systemPrompt,
          userPrompt,
          abortCtrl.signal
        );
      } else if (item.provider === 'gemini') {
        rawText = await callGemini(
          item.key,
          item.model,
          systemPrompt,
          userPrompt,
          abortCtrl.signal
        );
      } else if (item.provider === 'huggingface') {
        rawText = await callHuggingFace(
          item.key,
          item.model,
          systemPrompt,
          userPrompt,
          abortCtrl.signal
        );
      } else if (item.provider === 'ollama') {
        rawText = await callOllama(
          item.url || 'http://127.0.0.1:11434/api/chat',
          item.model,
          systemPrompt,
          userPrompt,
          abortCtrl.signal
        );
      } else if (item.provider === 'localSynthesizer') {
        const localResult = generateAutonomousSynthesis(query, sources, mode);
        clearTimeout(timeout);
        const duration = Date.now() - startTime;
        stepInfo.status = 'success';
        stepInfo.latency = duration;
        onStep(stepInfo);
        return {
          content: localResult.markdown,
          modelUsed: localResult.modelName,
          providerUsed: localResult.providerName,
          latencyMs: duration,
          followUps: localResult.followUps,
          cascadeHistory: attempted
        };
      }

      clearTimeout(timeout);
      const duration = Date.now() - startTime;
      stepInfo.status = 'success';
      stepInfo.latency = duration;
      onStep(stepInfo);

      const followUps = extractFollowUps(rawText, query);

      return {
        content: rawText,
        modelUsed: `${providerMeta.name} (${item.model})`,
        providerUsed: providerMeta.name,
        latencyMs: duration,
        followUps,
        cascadeHistory: attempted
      };
    } catch (err) {
      clearTimeout(timeout);
      const duration = Date.now() - startTime;
      const isTimeout = abortCtrl.signal.aborted;
      const reason = isTimeout ? 'Request timed out (12s limit)' : err.message;
      stepInfo.status = 'failed';
      stepInfo.latency = duration;
      stepInfo.reason = reason;
      attempted.push(stepInfo);
      onStep(stepInfo);
      console.warn(`[Cascade Auto-Switch] ${providerMeta.name} failed: ${reason}. Switching to next provider...`);
      // Seamlessly loops to next provider in cascade!
    }
  }

  // Final safety net: Local Extractive Synthesizer guarantees completion
  const fallbackResult = generateAutonomousSynthesis(query, sources, mode);
  return {
    content: fallbackResult.markdown,
    modelUsed: fallbackResult.modelName,
    providerUsed: fallbackResult.providerName,
    latencyMs: 10,
    followUps: fallbackResult.followUps,
    cascadeHistory: attempted
  };
}
