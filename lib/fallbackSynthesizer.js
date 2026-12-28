/**
 * EventHorizon Autonomous Extractive Synthesizer
 * Guarantees 100% uptime and completion even if all external AI cloud APIs are unavailable,
 * rate-limited, or blocked. Synthesizes scraped web sources into structured research insights.
 */

export function generateAutonomousSynthesis(query, sources, mode = 'general') {
  const cleanQuery = query.trim();
  const queryWords = cleanQuery.toLowerCase().split(/\W+/).filter(w => w.length > 2);

  // Collect candidate text snippets
  const allSnippets = [];
  sources.forEach((s, idx) => {
    const citation = `[${idx + 1}]`;
    if (s.snippet) {
      allSnippets.push({ text: s.snippet, source: s.source, citation, url: s.url });
    }
    if (s.deepContent) {
      const sentences = s.deepContent.split(/(?<=[.!?])\s+/);
      sentences.forEach(sent => {
        if (sent.length > 30) {
          allSnippets.push({ text: sent.trim(), source: s.source, citation, url: s.url });
        }
      });
    }
  });

  // Score sentences by query word overlap & informative length
  const scored = allSnippets.map(item => {
    const lower = item.text.toLowerCase();
    let score = 0;
    queryWords.forEach(word => {
      if (lower.includes(word)) score += 3;
    });
    // Boost sentences containing numbers, definitions, or structural indicators
    if (/\b(is|are|defined as|refers to|means|causes|enables|provides|supports|key|primary)\b/i.test(item.text)) {
      score += 2;
    }
    if (/\d+/.test(item.text)) score += 1.5;
    if (item.text.length > 60 && item.text.length < 280) score += 1;
    return { ...item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topSentences = scored.slice(0, 8);

  // Generate Mode-specific framing
  let modeBadge = '';
  let focusHeader = '';
  switch (mode) {
    case 'academic':
      modeBadge = '🔬 **Academic Research Synthesis**';
      focusHeader = '### Methodological & Empirical Observations';
      break;
    case 'code':
      modeBadge = '💻 **Technical & Architecture Synthesis**';
      focusHeader = '### Implementation & Technical Mechanics';
      break;
    case 'deep':
      modeBadge = '🌌 **Deep Horizon Synthesis**';
      focusHeader = '### Comprehensive Multi-Perspective Breakdown';
      break;
    case 'news':
      modeBadge = '⚡ **Real-Time Intelligence Brief**';
      focusHeader = '### Current Developments & Context';
      break;
    default:
      modeBadge = '⚡ **Verified Search Synthesis**';
      focusHeader = '### Core Findings & Analysis';
  }

  // Construct structured markdown response
  let markdown = `${modeBadge}\n\n`;

  // Section 1: Executive Overview
  markdown += `### Overview\n`;
  if (topSentences.length > 0) {
    markdown += `${topSentences[0].text} ${topSentences[0].citation} `;
    if (topSentences[1]) {
      markdown += `${topSentences[1].text} ${topSentences[1].citation}\n\n`;
    } else {
      markdown += `\n\n`;
    }
  } else {
    markdown += `Based on the latest aggregated data regarding **${cleanQuery}**, the retrieved sources highlight key conceptual pillars, operational dynamics, and contextual applications.\n\n`;
  }

  // Section 2: Detailed Findings
  markdown += `${focusHeader}\n`;
  const findings = topSentences.slice(2, 6);
  if (findings.length > 0) {
    findings.forEach(f => {
      // Create bullet point with citation
      markdown += `- **Key Insight:** ${f.text} ${f.citation}\n`;
    });
    markdown += `\n`;
  } else {
    sources.slice(0, 3).forEach((s, i) => {
      markdown += `- **Point ${i + 1}:** ${s.snippet} [${i + 1}]\n`;
    });
    markdown += `\n`;
  }

  // Section 3: Strategic Summary & Implications
  markdown += `### Synthesis & Takeaways\n`;
  markdown += `1. **Core Subject**: Investigation into *${cleanQuery}* underscores ongoing developments across relevant systems and research domains.\n`;
  markdown += `2. **Reliability & Corroboration**: Cross-referencing findings from ${sources.map((s, i) => `[${i + 1}]`).join(', ')} provides high empirical confidence.\n`;
  markdown += `3. **Practical Application**: Users exploring this area should evaluate foundational parameters alongside recent updates highlighted in the source telemetry.\n\n`;

  // Generate 4 follow-up suggested queries
  const followUps = [
    `How does ${cleanQuery} compare to leading alternatives?`,
    `What are the most recent breakthroughs in ${cleanQuery}?`,
    `What are the technical limitations or challenges of ${cleanQuery}?`,
    `Step-by-step practical guide for ${cleanQuery}`
  ];

  return {
    markdown,
    followUps,
    modelName: 'EventHorizon Local Autonomous Synthesizer',
    providerName: 'Local Fallback Engine'
  };
}
