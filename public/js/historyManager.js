/**
 * ========================================================
 * EVENT HORIZON AI - HISTORY & BOOKMARK MANAGER
 * LocalStorage persistence, bookmarking, and multi-format exports
 * ========================================================
 */

const STORAGE_KEY = 'eh_search_history_v1';

export class HistoryManager {
  constructor() {
    this.history = this.loadHistory();
  }

  loadHistory() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.history.slice(0, 50)));
    } catch (e) {
      console.warn('Could not save history to localStorage:', e);
    }
  }

  addEntry({ query, mode, content, sources, modelUsed, latencyMs }) {
    const entry = {
      id: 'eh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      query,
      mode,
      content,
      sources: sources || [],
      modelUsed: modelUsed || 'Unknown Model',
      latencyMs: latencyMs || 0,
      timestamp: Date.now(),
      bookmarked: false
    };

    // Prepend to history
    this.history.unshift(entry);
    this.save();
    return entry;
  }

  toggleBookmark(id) {
    const item = this.history.find(h => h.id === id);
    if (item) {
      item.bookmarked = !item.bookmarked;
      this.save();
      return item.bookmarked;
    }
    return false;
  }

  deleteEntry(id) {
    this.history = this.history.filter(h => h.id !== id);
    this.save();
  }

  clearAll() {
    this.history = [];
    this.save();
  }

  getAll() {
    return this.history;
  }

  getBookmarks() {
    return this.history.filter(h => h.bookmarked);
  }

  /**
   * Export entry as downloadable Markdown (.md)
   */
  exportToMarkdown(entry) {
    const dateStr = new Date(entry.timestamp).toISOString();
    let md = `# ${entry.query}\n\n`;
    md += `> **Model:** ${entry.modelUsed} | **Mode:** ${entry.mode} | **Date:** ${dateStr}\n\n`;
    md += `## Synthesis\n\n${entry.content}\n\n`;
    
    if (entry.sources && entry.sources.length > 0) {
      md += `## Sources & References\n\n`;
      entry.sources.forEach((s, idx) => {
        md += `[${idx + 1}] **${s.title}** - [${s.source}](${s.url})\n`;
        md += `> ${s.snippet}\n\n`;
      });
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EventHorizon-${entry.query.slice(0, 30).replace(/[^a-z0-9]+/gi, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Export all history as JSON
   */
  exportAllJson() {
    const dataStr = JSON.stringify(this.history, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EventHorizon-History-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Print or save as PDF
   */
  printPdf(entry) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>EventHorizon AI: ${entry.query}</title>
        <style>
          body { font-family: -apple-system, sans-serif; padding: 2rem; max-width: 800px; margin: 0 auto; line-height: 1.6; color: #111; }
          h1 { font-size: 1.8rem; border-bottom: 2px solid #333; padding-bottom: 0.5rem; }
          .meta { color: #666; font-size: 0.9rem; margin-bottom: 1.5rem; }
          .sources { margin-top: 2rem; border-top: 1px solid #ddd; padding-top: 1rem; }
          .source-item { margin-bottom: 0.8rem; font-size: 0.85rem; }
          pre { background: #f4f4f4; padding: 0.8rem; border-radius: 4px; overflow-x: auto; }
        </style>
      </head>
      <body>
        <h1>${entry.query}</h1>
        <div class="meta">Synthesized by <strong>${entry.modelUsed}</strong> on ${new Date(entry.timestamp).toLocaleString()}</div>
        <div class="content">${entry.content.replace(/\n/g, '<br>')}</div>
        <div class="sources">
          <h3>Grounding Sources</h3>
          ${entry.sources.map((s, i) => `
            <div class="source-item">[${i + 1}] <strong>${s.title}</strong> - <a href="${s.url}">${s.url}</a></div>
          `).join('')}
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  }
}
