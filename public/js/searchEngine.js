/**
 * ========================================================
 * EVENT HORIZON AI - CLIENT SEARCH ENGINE & STREAM CONTROLLER
 * Reads SSE stream, updates real-time cascade visualizer,
 * and renders progressive markdown tokens.
 * ========================================================
 */

import { renderMarkdown } from './markdownRenderer.js';

export class SearchEngine {
  constructor({ onStatus, onSources, onCascadeStep, onToken, onComplete, onError }) {
    this.onStatus = onStatus || (() => {});
    this.onSources = onSources || (() => {});
    this.onCascadeStep = onCascadeStep || (() => {});
    this.onToken = onToken || (() => {});
    this.onComplete = onComplete || (() => {});
    this.onError = onError || (() => {});
    this.abortController = null;
    this.currentText = '';
  }

  async execute({ query, mode, clientKeys, customPriority }) {
    this.abort();
    this.abortController = new AbortController();
    this.currentText = '';

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        signal: this.abortController.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          mode,
          clientKeys,
          customPriority
        })
      });

      if (!response.ok) {
        throw new Error(`Search request failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        // Handle both CRLF and LF SSE boundaries
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop(); // keep last incomplete chunk

        for (const block of blocks) {
          if (!block.trim()) continue;
          this.parseSSEBlock(block);
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Search aborted by user');
      } else {
        this.onError(err);
      }
    }
  }

  parseSSEBlock(block) {
    let eventType = 'message';
    let dataStr = '';

    const lines = block.split(/\r?\n/);
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataStr += line.slice(5).trim();
      }
    }

    if (!dataStr) return;

    try {
      const parsed = JSON.parse(dataStr);
      switch (eventType) {
        case 'status':
          this.onStatus(parsed);
          break;
        case 'sources':
          this.onSources(parsed);
          break;
        case 'cascade_step':
          this.onCascadeStep(parsed);
          break;
        case 'token':
          this.currentText += parsed.text;
          this.onToken(this.currentText, parsed.text);
          break;
        case 'complete':
          this.onComplete({ ...parsed, fullText: this.currentText });
          break;
        case 'error':
          this.onError(parsed);
          break;
      }
    } catch (e) {
      console.warn('Could not parse SSE JSON:', e, dataStr);
    }
  }

  abort() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}
