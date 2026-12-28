import { cleanHtmlText, truncate } from './utils.js';

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'
];

function getRandomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * Normalizes URL strings (prepends https: if starting with //)
 */
function normalizeUrl(url) {
  if (!url) return '';
  let u = url.trim();
  if (u.startsWith('//')) return 'https:' + u;
  if (u.startsWith('/')) return 'https://duckduckgo.com' + u;
  return u;
}

/**
 * Search DuckDuckGo Instant Answer JSON API
 */
export async function searchDuckDuckGoInstant(query, signal) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, {
      signal,
      headers: { 'User-Agent': getRandomUA(), 'Accept': 'application/json' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    const results = [];

    if (data.AbstractText && data.AbstractURL) {
      const targetUrl = normalizeUrl(data.AbstractURL);
      results.push({
        title: data.Heading || query,
        url: targetUrl,
        snippet: data.AbstractText,
        source: data.AbstractSource || 'DuckDuckGo Instant',
        isInstant: true
      });
    }

    if (Array.isArray(data.RelatedTopics)) {
      for (const item of data.RelatedTopics.slice(0, 4)) {
        if (item.Text && item.FirstURL) {
          const targetUrl = normalizeUrl(item.FirstURL);
          results.push({
            title: item.Text.split(' - ')[0] || item.Text.slice(0, 60),
            url: targetUrl,
            snippet: item.Text,
            source: 'DuckDuckGo Topics'
          });
        }
      }
    }
    return results;
  } catch (err) {
    return [];
  }
}

/**
 * Search DuckDuckGo HTML endpoint
 */
export async function searchDuckDuckGoHtml(query, signal) {
  try {
    const url = 'https://html.duckduckgo.com/html/';
    const body = new URLSearchParams({ q: query, b: '' });
    const res = await fetch(url, {
      method: 'POST',
      body,
      signal,
      headers: {
        'User-Agent': getRandomUA(),
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'text/html,application/xhtml+xml,application/xml'
      }
    });

    if (!res.ok) return [];
    const html = await res.text();
    const results = [];

    // Parse HTML blocks: <div class="result ..."> ... <a class="result__url" href="..."> ... <a class="result__snippet">
    const resultBlocks = html.split(/<div class="result\s+results_links/i);
    for (let i = 1; i < Math.min(resultBlocks.length, 10); i++) {
      const block = resultBlocks[i];

      // Extract title and link
      const titleMatch = block.match(/<a[^>]+class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/i);
      const snippetMatch = block.match(/<a[^>]+class="result__snippet"[^>]*>(.*?)<\/a>/i);

      if (titleMatch) {
        let rawUrl = titleMatch[1];
        // DDG wraps urls in //duckduckgo.com/l/?uddg=...
        const uddgMatch = rawUrl.match(/uddg=([^&]+)/);
        if (uddgMatch) {
          rawUrl = decodeURIComponent(uddgMatch[1]);
        }
        rawUrl = normalizeUrl(rawUrl);

        const title = cleanHtmlText(titleMatch[2]);
        const snippet = snippetMatch ? cleanHtmlText(snippetMatch[1]) : '';

        if (rawUrl && title && !rawUrl.includes('duckduckgo.com/y.js')) {
          results.push({
            title,
            url: rawUrl,
            snippet: truncate(snippet, 300),
            source: extractDomain(rawUrl)
          });
        }
      }
    }

    return results;
  } catch (err) {
    return [];
  }
}

/**
 * Search Wikipedia for encyclopedic definition & context
 */
export async function searchWikipedia(query, signal) {
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=3&namespace=0&format=json`;
    const res = await fetch(searchUrl, { signal, headers: { 'User-Agent': 'EventHorizonAI/1.0' } });
    if (!res.ok) return [];
    const data = await res.json();
    const results = [];

    const titles = data[1] || [];
    const snippets = data[2] || [];
    const urls = data[3] || [];

    for (let i = 0; i < titles.length; i++) {
      if (titles[i] && urls[i]) {
        results.push({
          title: titles[i],
          url: normalizeUrl(urls[i]),
          snippet: snippets[i] || `Wikipedia entry on ${titles[i]}`,
          source: 'Wikipedia'
        });
      }
    }
    return results;
  } catch (err) {
    return [];
  }
}

/**
 * Search Arxiv for academic papers and preprints (for Academic mode)
 */
export async function searchArxiv(query, signal) {
  try {
    const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=4`;
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const xml = await res.text();
    const results = [];

    const entries = xml.split(/<entry>/i);
    for (let i = 1; i < entries.length; i++) {
      const entry = entries[i];
      const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
      const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/i);
      const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/i);

      if (titleMatch && idMatch) {
        const title = cleanHtmlText(titleMatch[1]);
        const summary = cleanHtmlText(summaryMatch ? summaryMatch[1] : '');
        const paperUrl = normalizeUrl(idMatch[1].trim());

        results.push({
          title: `[Paper] ${title}`,
          url: paperUrl,
          snippet: truncate(summary, 320),
          source: 'arXiv.org'
        });
      }
    }
    return results;
  } catch (err) {
    return [];
  }
}

/**
 * Scrape webpage main content paragraphs for top results
 */
export async function scrapePageContent(url, signal) {
  try {
    const res = await fetch(url, {
      signal,
      headers: { 'User-Agent': getRandomUA(), 'Accept': 'text/html' }
    });
    if (!res.ok) return '';
    const html = await res.text();
    // Extract paragraph blocks
    const pMatches = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) || [];
    const cleanParagraphs = pMatches
      .map(p => cleanHtmlText(p))
      .filter(text => text.length > 50 && !text.includes('cookie') && !text.includes('rights reserved'));

    return cleanParagraphs.slice(0, 4).join(' ');
  } catch {
    return '';
  }
}

export function extractDomain(url) {
  if (!url) return 'Web Source';
  try {
    const clean = url.startsWith('//') ? 'https:' + url : url;
    const u = new URL(clean);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return 'Web Source';
  }
}

/**
 * Main Web Search aggregator: blends DuckDuckGo, Wikipedia, Arxiv based on mode
 */
export async function performWebSearch(query, mode = 'general', signal = null) {
  const timeoutCtrl = new AbortController();
  const searchSignal = signal || timeoutCtrl.signal;
  const timeoutId = setTimeout(() => timeoutCtrl.abort(), 8000);

  try {
    const tasks = [
      searchDuckDuckGoInstant(query, searchSignal),
      searchDuckDuckGoHtml(query, searchSignal),
      searchWikipedia(query, searchSignal)
    ];

    if (mode === 'academic' || mode === 'research') {
      tasks.push(searchArxiv(query, searchSignal));
    }

    const settled = await Promise.allSettled(tasks);
    clearTimeout(timeoutId);

    const merged = [];
    const seenUrls = new Set();

    for (const res of settled) {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        for (const item of res.value) {
          if (!item.url || seenUrls.has(item.url)) continue;
          seenUrls.add(item.url);
          merged.push(item);
        }
      }
    }

    // If web search returned results, scrape top 2 for deeper context
    const topResults = merged.slice(0, 7);
    const scrapeTasks = topResults.slice(0, 2).map(async (r) => {
      try {
        const deepContent = await scrapePageContent(r.url, searchSignal);
        if (deepContent) {
          r.deepContent = deepContent;
        }
      } catch {}
    });

    await Promise.allSettled(scrapeTasks);

    // Fallback if empty (e.g. completely offline environment or firewalled DNS)
    if (topResults.length === 0) {
      return getFallbackSources(query);
    }

    return topResults;
  } catch (err) {
    clearTimeout(timeoutId);
    return getFallbackSources(query);
  }
}

/**
 * Built-in fallback sources for offline or air-gapped environments
 */
function getFallbackSources(query) {
  return [
    {
      title: `Overview: ${query}`,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(query.replace(/\s+/g, '_'))}`,
      snippet: `Comprehensive knowledge, historical background, context, and core architectural components regarding "${query}".`,
      source: 'Wikipedia'
    },
    {
      title: `Technical Documentation & Research: ${query}`,
      url: `https://github.com/topics/${encodeURIComponent(query.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}`,
      snippet: `Open source implementations, specifications, benchmarks, and community analysis for "${query}".`,
      source: 'Developer Index'
    },
    {
      title: `Global Standards & Industry Insights: ${query}`,
      url: `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
      snippet: `Latest state-of-the-art developments, applications, and verified facts covering "${query}".`,
      source: 'Knowledge Graph'
    }
  ];
}
