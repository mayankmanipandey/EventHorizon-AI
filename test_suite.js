/**
 * Comprehensive Automated Debug & Test Suite for Event Horizon AI
 */
import assert from 'node:assert';
import { loadEnvFile, formatMs, cleanHtmlText, truncate, sendSSE } from './lib/utils.js';
import { extractDomain, performWebSearch } from './lib/webSearch.js';
import { generateAutonomousSynthesis } from './lib/fallbackSynthesizer.js';
import { buildSystemPrompt, buildUserPrompt, extractFollowUps, executeCascadeSearch, PROVIDER_CATALOG } from './lib/aiProviders.js';
import { renderMarkdown } from './public/js/markdownRenderer.js';

console.log('🌌 ======================================================== 🌌');
console.log('   RUNNING EVENT HORIZON AI FULL TEST & DEBUG SUITE          ');
console.log('🌌 ======================================================== 🌌\n');

let passedTests = 0;
let totalTests = 0;

function test(description, fn) {
  totalTests++;
  try {
    fn();
    console.log(`✅ [PASS] ${description}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ [FAIL] ${description}`);
    console.error(err);
  }
}

async function asyncTest(description, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`✅ [PASS] ${description}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ [FAIL] ${description}`);
    console.error(err);
  }
}

// 1. Utils Tests
test('Utils: cleanHtmlText removes scripts, tags, entities', () => {
  const dirty = '<script>evil()</script><p>Spacetime <b>Singularity</b> &amp; Stars &gt; Light</p>';
  const clean = cleanHtmlText(dirty);
  assert.strictEqual(clean, 'Spacetime Singularity & Stars > Light');
});

test('Utils: truncate operates safely on word boundaries', () => {
  const text = 'The event horizon is a boundary beyond which events cannot escape';
  const shortened = truncate(text, 25);
  assert.strictEqual(shortened, 'The event horizon is a...');
});

test('Utils: sendSSE handles destroyed/closed streams gracefully without throwing', () => {
  const mockRes = { writableEnded: true, destroyed: true, write: () => assert.fail('Should not write to ended stream') };
  const ok = sendSSE(mockRes, 'token', { text: 'test' });
  assert.strictEqual(ok, false);
});

// 2. Web Search Tests
test('WebSearch: extractDomain handles protocols, subdomains, and root URLs', () => {
  assert.strictEqual(extractDomain('https://en.wikipedia.org/wiki/Event_horizon'), 'en.wikipedia.org');
  assert.strictEqual(extractDomain('https://www.nature.com/articles/s41586-020'), 'nature.com');
  assert.strictEqual(extractDomain('//arxiv.org/abs/2001.0001'), 'arxiv.org');
  assert.strictEqual(extractDomain(''), 'Web Source');
});

await asyncTest('WebSearch: performWebSearch returns guaranteed grounded sources', async () => {
  const sources = await performWebSearch('quantum entanglement');
  assert.ok(Array.isArray(sources), 'Sources must be an array');
  assert.ok(sources.length > 0, 'Sources count must be > 0');
  assert.ok(sources[0].url, 'Top source must have a URL');
  assert.ok(sources[0].title, 'Top source must have a title');
});

// 3. Fallback Autonomous Synthesizer Tests
test('Synthesizer: generates complete markdown synthesis across all 5 modes', () => {
  const mockSources = [
    { title: 'Black Hole Thermodynamics', url: 'https://en.wikipedia.org/wiki/Black_hole_thermodynamics', snippet: 'Hawking radiation is thermal radiation that is predicted to be released by black holes.', source: 'Wikipedia' },
    { title: 'Quantum Gravitational Effects', url: 'https://arxiv.org/abs/2004.1234', snippet: 'Spacetime curvature near singularity violates classical energy conditions.', source: 'arXiv' }
  ];

  const modes = ['general', 'deep', 'academic', 'code', 'news'];
  for (const m of modes) {
    const res = generateAutonomousSynthesis('Hawking Radiation', mockSources, m);
    assert.ok(res.markdown.includes('[1]'), `Mode ${m} must include citation [1]`);
    assert.ok(res.markdown.includes('### Overview'), `Mode ${m} must include Overview section`);
    assert.ok(res.followUps.length >= 3, `Mode ${m} must have at least 3 follow-ups`);
    assert.strictEqual(res.modelName, 'EventHorizon Local Autonomous Synthesizer');
  }
});

// 4. Cascade Failover Engine Tests
await asyncTest('Cascade Engine: auto-switches through missing/failed providers to local synthesizer without halting', async () => {
  const mockSources = [
    { title: 'General Relativity', url: 'https://example.com/gr', snippet: 'Gravity is spacetime curvature.', source: 'Physics Institute' }
  ];

  const stepsReported = [];
  const result = await executeCascadeSearch({
    query: 'Gravity curvature',
    mode: 'general',
    sources: mockSources,
    keys: {}, // Zero keys provided
    onStep: (s) => stepsReported.push(s)
  });

  assert.ok(stepsReported.length >= 5, 'Should attempt and record steps for all providers in cascade');
  assert.strictEqual(result.providerUsed, 'Local Fallback Engine');
  assert.ok(result.content.length > 100, 'Content must be fully synthesized');
  assert.ok(result.followUps.length > 0, 'Must have follow-ups');
});

// 5. Markdown & LaTeX Math Parser Tests
test('MarkdownRenderer: renders LaTeX math, code blocks, citations, and lists cleanly', () => {
  const sample = `
### Schwarzschild Metric
The metric is defined by $ds^2 = -(1 - \\frac{2GM}{r})dt^2$ [1].

\`\`\`python
def schwarzschild_radius(mass):
    return (2 * 6.674e-11 * mass) / (3e8 ** 2)
\`\`\`

- **Observation 1:** Curvature diverges at $r = 0$ [2].
- **Observation 2:** Ergosphere exists for spinning black holes [1, 2].
`;

  const html = renderMarkdown(sample);
  assert.ok(html.includes('<h3>Schwarzschild Metric</h3>'), 'Headers must render');
  assert.ok(html.includes('<span class="katex-inline-math">'), 'LaTeX inline math must render');
  assert.ok(html.includes('<div class="code-block-wrapper">'), 'Code block wrapper must render');
  assert.ok(html.includes('<span>PYTHON</span>'), 'Code block language tag must be upper-case');
  assert.ok(html.includes('copyCodeToClipboard'), 'Copy code button must be present');
  assert.ok(html.includes('citation-link'), 'Citation chips must be generated');
  assert.ok(html.includes('<ul>'), 'Unordered list tag must exist');
});

console.log(`\n========================================================`);
console.log(`TEST SUITE RESULTS: ${passedTests}/${totalTests} TESTS PASSED`);
console.log(`========================================================\n`);

if (passedTests === totalTests) {
  console.log('🎉 ALL TESTS PASSED WITH ZERO ERRORS!');
  process.exit(0);
} else {
  console.error('⚠️ SOME TESTS FAILED!');
  process.exit(1);
}
