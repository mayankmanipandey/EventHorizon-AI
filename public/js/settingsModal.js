/**
 * ========================================================
 * EVENT HORIZON AI - SETTINGS & API KEY VAULT
 * Stores user keys securely in localStorage and provides
 * live latency ping testing for all free AI providers.
 * ========================================================
 */

const SETTINGS_KEY = 'eh_settings_v1';

export class SettingsModal {
  constructor() {
    this.settings = this.loadSettings();
    this.modalEl = document.getElementById('settings-modal');
    this.initForm();
  }

  loadSettings() {
    try {
      const data = localStorage.getItem(SETTINGS_KEY);
      return data ? JSON.parse(data) : {
        GROQ_API_KEY: '',
        OPENROUTER_API_KEY: '',
        GEMINI_API_KEY: '',
        HUGGINGFACE_API_KEY: '',
        OLLAMA_URL: 'http://127.0.0.1:11434/api/chat'
      };
    } catch {
      return {
        GROQ_API_KEY: '',
        OPENROUTER_API_KEY: '',
        GEMINI_API_KEY: '',
        HUGGINGFACE_API_KEY: '',
        OLLAMA_URL: 'http://127.0.0.1:11434/api/chat'
      };
    }
  }

  saveSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Could not save settings:', e);
    }
  }

  getKeys() {
    return { ...this.settings };
  }

  initForm() {
    if (!this.modalEl) return;

    // Populate inputs
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val || '';
    };

    setVal('key-groq', this.settings.GROQ_API_KEY);
    setVal('key-openrouter', this.settings.OPENROUTER_API_KEY);
    setVal('key-gemini', this.settings.GEMINI_API_KEY);
    setVal('key-hf', this.settings.HUGGINGFACE_API_KEY);
    setVal('key-ollama', this.settings.OLLAMA_URL);

    // Save button
    const saveBtn = document.getElementById('save-settings-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const getVal = (id) => (document.getElementById(id)?.value || '').trim();
        this.saveSettings({
          GROQ_API_KEY: getVal('key-groq'),
          OPENROUTER_API_KEY: getVal('key-openrouter'),
          GEMINI_API_KEY: getVal('key-gemini'),
          HUGGINGFACE_API_KEY: getVal('key-hf'),
          OLLAMA_URL: getVal('key-ollama') || 'http://127.0.0.1:11434/api/chat'
        });
        this.close();
      });
    }

    // Close buttons
    const closeBtn = document.getElementById('close-settings-btn');
    if (closeBtn) closeBtn.addEventListener('click', () => this.close());

    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    // Test buttons for each provider
    this.bindTestButton('test-groq-btn', 'groq', 'key-groq');
    this.bindTestButton('test-openrouter-btn', 'openrouter', 'key-openrouter');
    this.bindTestButton('test-gemini-btn', 'gemini', 'key-gemini');
    this.bindTestButton('test-hf-btn', 'huggingface', 'key-hf');
    this.bindTestButton('test-ollama-btn', 'ollama', 'key-ollama');
  }

  bindTestButton(btnId, provider, inputId) {
    const btn = document.getElementById(btnId);
    if (!btn) return;

    btn.addEventListener('click', async () => {
      const input = document.getElementById(inputId);
      const val = (input?.value || '').trim();
      const statusLabel = document.getElementById(`${provider}-test-status`);

      if (!val && provider !== 'ollama') {
        if (statusLabel) {
          statusLabel.textContent = '❌ Key required';
          statusLabel.style.color = '#ef4444';
        }
        return;
      }

      if (statusLabel) {
        statusLabel.textContent = '⏳ Testing connection...';
        statusLabel.style.color = '#38bdf8';
      }

      btn.disabled = true;

      try {
        const res = await fetch('/api/test-provider', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider,
            key: val,
            url: provider === 'ollama' ? val : undefined
          })
        });

        const data = await res.json();
        if (statusLabel) {
          if (data.success) {
            statusLabel.textContent = `✅ Connected (${data.latency}ms)`;
            statusLabel.style.color = '#10b981';
          } else {
            statusLabel.textContent = `❌ ${data.detail || data.error || 'Failed'}`;
            statusLabel.style.color = '#ef4444';
          }
        }
      } catch (err) {
        if (statusLabel) {
          statusLabel.textContent = `❌ ${err.message}`;
          statusLabel.style.color = '#ef4444';
        }
      } finally {
        btn.disabled = false;
      }
    });
  }

  open() {
    if (this.modalEl) this.modalEl.classList.add('open');
  }

  close() {
    if (this.modalEl) this.modalEl.classList.remove('open');
  }
}
