/**
 * ========================================================
 * EVENT HORIZON AI - MAIN APPLICATION ORCHESTRATOR
 * Integrates 3D CosmicCanvas, Tilt3DEngine, AudioFX,
 * Cascade Monitor, TTS Voice, History, and Search
 * ========================================================
 */

import { CosmicCanvas } from './cosmicCanvas.js';
import { Tilt3DEngine } from './tilt3d.js';
import { CosmicAudio } from './audioFX.js';
import { SearchEngine } from './searchEngine.js';
import { HistoryManager } from './historyManager.js';
import { SettingsModal } from './settingsModal.js';
import { CosmicTTS } from './ttsVoice.js';
import { renderMarkdown } from './markdownRenderer.js';

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

class EventHorizonApp {
  constructor() {
    this.currentMode = 'general';
    this.currentTheme = localStorage.getItem('eh_theme') || 'blackhole';
    this.currentSources = [];
    this.currentEntry = null;

    // Initialize Subsystems
    document.body.setAttribute('data-theme', this.currentTheme);
    this.canvas = new CosmicCanvas('cosmic-canvas');
    this.tilt3d = new Tilt3DEngine();
    this.audio = new CosmicAudio();
    this.historyMgr = new HistoryManager();
    this.settingsModal = new SettingsModal();
    this.tts = new CosmicTTS();

    this.initElements();
    this.initSearchEngine();
    this.bindEvents();
    this.updateThemeUI();
    this.renderCascadeNodesInitial();
  }

  initElements() {
    this.searchInput = document.getElementById('search-input');
    this.searchBtn = document.getElementById('search-btn');
    this.micBtn = document.getElementById('mic-btn');
    this.clearBtn = document.getElementById('clear-btn');
    this.themeBtn = document.getElementById('theme-toggle-btn');
    this.audioBtn = document.getElementById('audio-toggle-btn');
    this.settingsBtn = document.getElementById('settings-btn');
    this.historyBtn = document.getElementById('history-btn');

    this.heroSection = document.getElementById('hero-section');
    this.cascadeCard = document.getElementById('cascade-monitor-card');
    this.cascadePipeline = document.getElementById('cascade-pipeline');
    this.cascadeStatusLabel = document.getElementById('cascade-status-label');

    this.resultsContainer = document.getElementById('results-container');
    this.sourcesGrid = document.getElementById('sources-grid');
    this.synthesisContent = document.getElementById('synthesis-content');
    this.modelBadge = document.getElementById('model-active-badge');
    this.latencyBadge = document.getElementById('latency-badge');
    this.sourcesCountBadge = document.getElementById('sources-count-badge');
    this.followupsCard = document.getElementById('followups-card');
    this.followupsList = document.getElementById('followups-list');

    // TTS Buttons
    this.ttsPlayBtn = document.getElementById('tts-play-btn');
    this.ttsStopBtn = document.getElementById('tts-stop-btn');
    this.ttsSpeedSelect = document.getElementById('tts-speed-select');

    // Action Buttons
    this.copyAnswerBtn = document.getElementById('copy-answer-btn');
    this.exportMdBtn = document.getElementById('export-md-btn');
    this.printPdfBtn = document.getElementById('print-pdf-btn');
    this.bookmarkBtn = document.getElementById('bookmark-btn');

    // History Drawer
    this.historyDrawer = document.getElementById('history-drawer');
    this.historyList = document.getElementById('history-list');
    this.closeHistoryBtn = document.getElementById('close-history-btn');
    this.clearHistoryBtn = document.getElementById('clear-history-btn');
  }

  initSearchEngine() {
    this.searchEngine = new SearchEngine({
      onStatus: (status) => {
        this.cascadeStatusLabel.textContent = status.message;
      },
      onSources: ({ sources, latency, count }) => {
        this.currentSources = sources;
        this.renderSources(sources);
        if (this.sourcesCountBadge) {
          this.sourcesCountBadge.textContent = `${count} Sources Grounded`;
        }
      },
      onCascadeStep: (step) => {
        this.updateCascadeNode(step);
      },
      onToken: (fullText, token) => {
        this.synthesisContent.innerHTML = renderMarkdown(fullText);
      },
      onComplete: (data) => {
        this.audio.playSuccessChime();
        this.modelBadge.textContent = data.modelUsed;
        this.latencyBadge.textContent = `${data.latencyMs}ms`;
        this.cascadeStatusLabel.textContent = `Completed via ${data.modelUsed}`;

        this.renderFollowups(data.followUps);

        // Save to History
        this.currentEntry = this.historyMgr.addEntry({
          query: this.searchInput.value.trim(),
          mode: this.currentMode,
          content: data.fullText,
          sources: this.currentSources,
          modelUsed: data.modelUsed,
          latencyMs: data.latencyMs
        });

        this.searchBtn.disabled = false;
        this.searchBtn.innerHTML = `<span>Search</span>`;
      },
      onError: (err) => {
        this.cascadeStatusLabel.textContent = `Error: ${err.message || 'Operation failed'}`;
        this.searchBtn.disabled = false;
        this.searchBtn.innerHTML = `<span>Search</span>`;
      }
    });
  }

  bindEvents() {
    // Search Trigger
    this.searchBtn.addEventListener('click', () => this.startSearch());
    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.startSearch();
    });

    if (this.clearBtn) {
      this.clearBtn.addEventListener('click', () => {
        this.searchInput.value = '';
        this.searchInput.focus();
      });
    }

    // Search Modes selection
    document.querySelectorAll('.mode-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.mode-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.currentMode = pill.getAttribute('data-mode') || 'general';
      });
    });

    // Suggested Chips click
    document.querySelectorAll('.prompt-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        this.searchInput.value = chip.textContent.trim();
        this.startSearch();
      });
    });

    // Theme Switch
    this.themeBtn.addEventListener('click', () => {
      this.toggleTheme();
    });

    // Audio Mute Toggle
    this.audioBtn.addEventListener('click', () => {
      const isMuted = this.audio.toggleMute();
      this.audioBtn.textContent = isMuted ? '🔇 Audio Muted' : '🔊 Cosmic Audio';
    });
    this.audioBtn.textContent = this.audio.muted ? '🔇 Audio Muted' : '🔊 Cosmic Audio';

    // Settings Modal
    this.settingsBtn.addEventListener('click', () => this.settingsModal.open());

    // History Drawer
    this.historyBtn.addEventListener('click', () => this.openHistory());
    if (this.closeHistoryBtn) this.closeHistoryBtn.addEventListener('click', () => this.closeHistory());
    if (this.clearHistoryBtn) {
      this.clearHistoryBtn.addEventListener('click', () => {
        if (confirm('Clear all search history?')) {
          this.historyMgr.clearAll();
          this.renderHistoryList();
        }
      });
    }

    // Follow-ups click delegation (secure, quote-safe)
    if (this.followupsList) {
      this.followupsList.addEventListener('click', (e) => {
        const item = e.target.closest('.followup-item');
        if (item && item.dataset.query) {
          const query = decodeURIComponent(item.dataset.query);
          this.startSearch(query);
        }
      });
    }

    // Voice Search
    if (this.micBtn) {
      this.bindVoiceRecognition();
    }

    // Synthesis Actions
    if (this.copyAnswerBtn) {
      this.copyAnswerBtn.addEventListener('click', () => {
        if (this.currentEntry?.content) {
          navigator.clipboard.writeText(this.currentEntry.content);
          this.copyAnswerBtn.textContent = '✓ Copied!';
          setTimeout(() => { this.copyAnswerBtn.textContent = '📋 Copy Answer'; }, 2000);
        }
      });
    }

    if (this.exportMdBtn) {
      this.exportMdBtn.addEventListener('click', () => {
        if (this.currentEntry) this.historyMgr.exportToMarkdown(this.currentEntry);
      });
    }

    if (this.printPdfBtn) {
      this.printPdfBtn.addEventListener('click', () => {
        if (this.currentEntry) this.historyMgr.printPdf(this.currentEntry);
      });
    }

    if (this.bookmarkBtn) {
      this.bookmarkBtn.addEventListener('click', () => {
        if (this.currentEntry) {
          const isBookmarked = this.historyMgr.toggleBookmark(this.currentEntry.id);
          this.bookmarkBtn.textContent = isBookmarked ? '★ Bookmarked' : '☆ Bookmark';
        }
      });
    }

    // TTS Controls
    if (this.ttsPlayBtn) {
      this.ttsPlayBtn.addEventListener('click', () => {
        if (!this.currentEntry?.content) return;
        if (this.tts.isPlaying) {
          if (this.tts.isPaused) {
            this.tts.resume(() => this.updateTtsUI());
          } else {
            this.tts.pause(() => this.updateTtsUI());
          }
        } else {
          this.tts.speak(this.currentEntry.content, () => this.updateTtsUI());
        }
      });
    }

    if (this.ttsStopBtn) {
      this.ttsStopBtn.addEventListener('click', () => {
        this.tts.stop(() => this.updateTtsUI());
      });
    }

    if (this.ttsSpeedSelect) {
      this.ttsSpeedSelect.addEventListener('change', (e) => {
        this.tts.setRate(e.target.value);
      });
    }

    // Global copy code callback
    window.copyCodeToClipboard = (btn) => {
      const wrapper = btn.closest('.code-block-wrapper');
      const code = wrapper.querySelector('pre code').innerText;
      navigator.clipboard.writeText(code);
      const span = btn.querySelector('span') || btn;
      span.textContent = 'Copied!';
      setTimeout(() => { span.textContent = 'Copy'; }, 1800);
    };

    // Global citation highlight
    window.highlightSourceCard = (num, e) => {
      if (e) e.preventDefault();
      const card = document.getElementById(`source-card-${num}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.borderColor = 'var(--accent-primary)';
        card.style.boxShadow = '0 0 30px var(--accent-glow)';
        card.style.transform = 'perspective(1000px) translateZ(24px) scale(1.04)';
        setTimeout(() => {
          card.style.borderColor = '';
          card.style.boxShadow = '';
          card.style.transform = '';
        }, 2200);
      }
    };
  }

  bindVoiceRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.micBtn.style.display = 'none';
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      this.micBtn.classList.add('listening');
    };

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      this.searchInput.value = transcript;
      this.startSearch();
    };

    recognition.onend = () => {
      this.micBtn.classList.remove('listening');
    };

    recognition.onerror = () => {
      this.micBtn.classList.remove('listening');
    };

    this.micBtn.addEventListener('click', () => {
      try {
        recognition.start();
      } catch {
        recognition.stop();
      }
    });
  }

  startSearch(queryOverride = null) {
    const query = (queryOverride || this.searchInput.value).trim();
    if (!query) return;

    this.searchInput.value = query;
    this.audio.playWarpSearch();

    this.searchBtn.disabled = true;
    this.searchBtn.innerHTML = `<span>Searching...</span>`;

    // Make UI compact
    this.heroSection.classList.add('minimized');
    this.cascadeCard.style.display = 'block';
    this.resultsContainer.style.display = 'flex';
    this.synthesisContent.innerHTML = '<p class="loading-pulse">Harmonizing multi-source signals and synthesizing intelligence...</p>';
    this.sourcesGrid.innerHTML = '';
    this.followupsList.innerHTML = '';

    this.renderCascadeNodesInitial();

    const clientKeys = this.settingsModal.getKeys();

    this.searchEngine.execute({
      query,
      mode: this.currentMode,
      clientKeys
    });
  }

  toggleTheme() {
    const next = this.currentTheme === 'blackhole' ? 'sun' : 'blackhole';
    this.currentTheme = next;
    document.body.setAttribute('data-theme', next);
    localStorage.setItem('eh_theme', next);
    this.canvas.setTheme(next);
    this.audio.playThemeSwitch(next === 'sun');
    this.updateThemeUI();
  }

  updateThemeUI() {
    const isSun = this.currentTheme === 'sun';
    this.themeBtn.innerHTML = isSun
      ? `<span>☀️ Solaris (Sun)</span>`
      : `<span>🕳️ Singularity (Black Hole)</span>`;
  }

  updateTtsUI() {
    if (!this.ttsPlayBtn) return;
    if (this.tts.isPlaying && !this.tts.isPaused) {
      this.ttsPlayBtn.innerHTML = '⏸ Pause';
    } else if (this.tts.isPlaying && this.tts.isPaused) {
      this.ttsPlayBtn.innerHTML = '▶ Resume';
    } else {
      this.ttsPlayBtn.innerHTML = '🔊 Read Aloud';
    }
  }

  renderCascadeNodesInitial() {
    const defaultPipeline = [
      { id: 'groq', name: 'Groq Cloud', model: 'Llama 3.3 70B' },
      { id: 'openrouter', name: 'OpenRouter', model: 'DeepSeek R1 Free' },
      { id: 'gemini', name: 'Gemini Flash', model: 'Gemini 2.0 Free' },
      { id: 'huggingface', name: 'Hugging Face', model: 'Llama 3.2 3B' },
      { id: 'localSynthesizer', name: 'Local Engine', model: 'Autonomous Extractive' }
    ];

    this.cascadePipeline.innerHTML = defaultPipeline.map((item, idx) => `
      <div class="cascade-node" id="cascade-node-${item.id}">
        <div class="node-header">
          <span>${item.name}</span>
          <span class="node-badge" id="badge-${item.id}">Standby</span>
        </div>
        <div class="node-model">${item.model}</div>
      </div>
      ${idx < defaultPipeline.length - 1 ? '<span class="cascade-connector">➔</span>' : ''}
    `).join('');
  }

  updateCascadeNode(step) {
    const node = document.getElementById(`cascade-node-${step.provider}`);
    const badge = document.getElementById(`badge-${step.provider}`);
    if (!node || !badge) return;

    node.classList.remove('status-attempting', 'status-success', 'status-failed', 'status-skipped');

    if (step.status === 'attempting') {
      node.classList.add('status-attempting');
      badge.textContent = 'Querying...';
      badge.style.color = '#38bdf8';
    } else if (step.status === 'success') {
      node.classList.add('status-success');
      badge.textContent = `Active (${step.latency}ms)`;
      badge.style.color = '#10b981';
    } else if (step.status === 'failed') {
      node.classList.add('status-failed');
      badge.textContent = 'Rate Limit / Skipped';
      badge.style.color = '#ef4444';
      this.audio.playCascadeSwitch();
    } else if (step.status === 'skipped_no_key') {
      node.classList.add('status-skipped');
      badge.textContent = 'No Key';
      badge.style.color = '#64748b';
    }
  }

  renderSources(sources) {
    this.sourcesGrid.innerHTML = sources.map((s, idx) => `
      <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="source-card" id="source-card-${idx + 1}">
        <div class="source-meta">
          <span class="source-badge">[${idx + 1}]</span>
          <span class="source-domain">${escapeHtml(s.source || 'Web Source')}</span>
        </div>
        <div class="source-title">${escapeHtml(s.title)}</div>
        <div class="source-snippet">${escapeHtml(s.snippet)}</div>
      </a>
    `).join('');
  }

  renderFollowups(followUps) {
    if (!followUps || followUps.length === 0) {
      this.followupsCard.style.display = 'none';
      return;
    }
    this.followupsCard.style.display = 'block';
    this.followupsList.innerHTML = followUps.map(f => `
      <div class="followup-item" data-query="${encodeURIComponent(f)}">
        <span>🔍</span>
        <span>${escapeHtml(f)}</span>
      </div>
    `).join('');
  }

  openHistory() {
    this.renderHistoryList();
    this.historyDrawer.classList.add('open');
  }

  closeHistory() {
    this.historyDrawer.classList.remove('open');
  }

  renderHistoryList() {
    const list = this.historyMgr.getAll();
    if (list.length === 0) {
      this.historyList.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem;">No search history recorded yet.</p>';
      return;
    }

    this.historyList.innerHTML = list.map(item => `
      <div class="history-card" style="background: var(--bg-card); background-image: var(--wood-grain); border: var(--wood-border); border-radius: 12px; padding: 0.85rem; margin-bottom: 0.75rem; box-shadow: var(--wood-bevel);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
          <span style="font-size: 0.7rem; color: var(--text-muted);">${new Date(item.timestamp).toLocaleDateString()}</span>
          <span style="font-size: 0.7rem; color: var(--accent-primary); font-weight: 700;">${escapeHtml(item.modelUsed)}</span>
        </div>
        <div style="font-weight: 600; font-size: 0.9rem; cursor: pointer; color: var(--text-primary);" onclick="window.app.loadPastSearch('${item.id}')">
          ${escapeHtml(item.query)}
        </div>
      </div>
    `).join('');
  }

  loadPastSearch(id) {
    const item = this.historyMgr.getAll().find(h => h.id === id);
    if (!item) return;

    this.closeHistory();
    this.searchInput.value = item.query;
    this.currentEntry = item;
    this.currentSources = item.sources;

    this.heroSection.classList.add('minimized');
    this.cascadeCard.style.display = 'block';
    this.resultsContainer.style.display = 'flex';

    this.renderSources(item.sources);
    this.synthesisContent.innerHTML = renderMarkdown(item.content);
    this.modelBadge.textContent = item.modelUsed;
    this.latencyBadge.textContent = `${item.latencyMs}ms`;
    this.cascadeStatusLabel.textContent = `Restored from History: ${item.modelUsed}`;
  }
}

// Bootstrap
window.addEventListener('DOMContentLoaded', () => {
  window.app = new EventHorizonApp();
});
