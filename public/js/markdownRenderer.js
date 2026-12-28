/**
 * ========================================================
 * EVENT HORIZON AI - LIGHTWEIGHT CLIENT MARKDOWN RENDERER
 * Zero-dependency, secure markdown parser with:
 * - Code syntax blocks + Copy button
 * - Interactive citation links [1], [2]
 * - LaTeX math notation styling ($...$, $$...$$)
 * - Safe HTML escaping & Windows CRLF compatibility
 * ========================================================
 */

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderMarkdown(md) {
  if (!md) return '';

  // Normalize Windows CRLF to LF
  let html = md.replace(/\r\n/g, '\n');

  // 1. Extract and preserve Code Blocks
  const codeBlocks = [];
  html = html.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const index = codeBlocks.length;
    const cleanLang = lang || 'code';
    const escapedCode = escapeHtml(code.trim());
    codeBlocks.push(`
      <div class="code-block-wrapper">
        <div class="code-block-header">
          <span>${cleanLang.toUpperCase()}</span>
          <button class="copy-code-btn" onclick="window.copyCodeToClipboard(this)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            <span>Copy</span>
          </button>
        </div>
        <pre><code>${escapedCode}</code></pre>
      </div>
    `);
    return `@@@CODEBLOCK_${index}@@@`;
  });

  // 2. Escape general HTML
  html = escapeHtml(html);

  // 3. LaTeX Math formatting
  // Display Math $$...$$
  html = html.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
    return `<div class="katex-display-math"><code>${math.trim()}</code></div>`;
  });
  // Inline Math $...$
  html = html.replace(/\$([^\$\n]+)\$/g, (_, math) => {
    return `<span class="katex-inline-math"><code>${math.trim()}</code></span>`;
  });

  // 4. Citations: [1], [2], [1, 2] -> compact inline interactive chips
  html = html.replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, digits) => {
    const list = digits.split(',').map(d => d.trim());
    return list.map(num => `<a class="citation-link" href="#source-${num}" onclick="window.highlightSourceCard(${num}, event)">[${num}]</a>`).join(' ');
  });

  // 5. Headers
  html = html.replace(/^####\s+(.*?)$/gm, '<h4>$1</h4>');
  html = html.replace(/^###\s+(.*?)$/gm, '<h3>$1</h3>');
  html = html.replace(/^##\s+(.*?)$/gm, '<h2>$1</h2>');
  html = html.replace(/^#\s+(.*?)$/gm, '<h1>$1</h1>');

  // 6. Blockquotes
  html = html.replace(/^>\s+(.*?)$/gm, '<blockquote>$1</blockquote>');

  // 7. Bold & Italics
  html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // 8. Inline Code `code`
  html = html.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');

  // 9. Unordered Lists: group consecutive lines into a single <ul>
  html = html.replace(/((?:^\s*[-*]\s+.*$\n?)+)/gm, (match) => {
    const items = match.trim().split('\n').map(line => {
      const content = line.replace(/^\s*[-*]\s+/, '');
      return `<li>${content}</li>`;
    }).join('\n');
    return `<ul>\n${items}\n</ul>\n`;
  });

  // 10. Numbered Lists: group consecutive lines into a single <ol>
  html = html.replace(/((?:^\s*\d+\.\s+.*$\n?)+)/gm, (match) => {
    const items = match.trim().split('\n').map(line => {
      const matchNum = line.match(/^\s*(\d+)\.\s+(.*)$/);
      if (matchNum) {
        return `<li value="${matchNum[1]}">${matchNum[2]}</li>`;
      }
      return `<li>${line}</li>`;
    }).join('\n');
    return `<ol>\n${items}\n</ol>\n`;
  });

  // 11. Paragraphs (lines separated by double newlines)
  const paragraphs = html.split(/\n{2,}/);
  html = paragraphs.map(p => {
    const trimmed = p.trim();
    if (!trimmed) return '';
    if (
      trimmed.startsWith('<h') ||
      trimmed.startsWith('<ul') ||
      trimmed.startsWith('<ol') ||
      trimmed.startsWith('<blockquote') ||
      trimmed.includes('@@@CODEBLOCK_')
    ) {
      return trimmed;
    }
    return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
  }).join('\n\n');

  // Restore Code Blocks
  codeBlocks.forEach((block, idx) => {
    html = html.replace(`@@@CODEBLOCK_${idx}@@@`, block);
  });

  return html;
}
