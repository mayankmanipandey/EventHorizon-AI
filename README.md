# 🌌 Event Horizon AI - Cosmic Multi-Model Search Engine

> **Autonomous AI Search Application with Instant Free-Model Failover, 3D Spatial Canvas, Frosted Glass Textures, and Hardwood Observatory Craftsmanship (Black Hole 🕳️ & Sun ☀️)**

Event Horizon AI is an intelligent search and research engine built to **never stop**. It orchestrates a resilient multi-tier auto-switching cascade across all available free AI models (Groq Cloud, OpenRouter Free, Google Gemini Flash, Hugging Face Serverless, Local Ollama, and an Autonomous Local Synthesizer) while pulling ground-truth context from live web searches (DuckDuckGo, Wikipedia, arXiv, and web content scrapers).

---

## 🎨 3D, Glassy Texture & Woody Craftsmanship Feel

### 1. 🕳️ 3D Perspective & Spatial Physics
- **3D Interactive Tilt & Parallax Engine**: Cards, capsules, and containers respond smoothly to cursor movements with real-time `perspective(1000px)`, `rotateX()`, and `rotateY()` rotation.
- **Dynamic Specular Glass Glare**: Cursor movement projects a moving specular light flare across the frosted glass surfaces.
- **3D Spatial Cosmic Canvas**: Real 3D vector coordinates `(x, y, z)` and perspective projection. The black hole accretion disk and solar corona rotate in full 3D space with depth sorting (Painter's algorithm) and mouse-driven 3D camera angles.

### 2. 🪟 Aerogel & Crystal Glass Texture
- Heavy multi-stop refractive frosted blur (`backdrop-filter: blur(28px) saturate(200%)`).
- Specular glass top-bevel highlights (`inset 0 1px 1px 0 rgba(255, 255, 255, 0.35)`).
- Prismatic cyan/violet and amber edge dispersion on card rims.

### 3. 🪵 Handcrafted Hardwood Feel (Astronomical Observatory Aesthetic)
- **Black Hole Theme ("Singularity" 🕳️)**:
  - **Smoked Ebony & Petrified Obsidian Oak**: Deep organic woodgrain textures with subtle striations embedded behind the frosted glass.
  - "Starlight Resin on Ebony": Veins of radiant cyan and violet neon flowing through dark carbon timber bezels.
- **Sun Theme ("Solaris / Helios" ☀️)**:
  - **Warm Polished Rosewood & Burl Teak**: Rich mahogany and cedar woodgrain bands with amber chatoyancy and golden brass/copper edge trims.
  - Incandescent amber resin channels framing the search capsule and research cards.

---

## 🌟 Key Features

### 1. 🔄 Unstoppable Auto-Switching AI Cascade
- **Zero-Downtime Guarantee**: If any AI provider encounters a **429 (Rate Limit)**, **500/503 (Overloaded)**, **401 (Invalid/Missing Key)**, or **Timeout**, the system seamlessly cascades to the next provider in milliseconds without halting your research.
- **Visual Cascade Live Monitor**: Watch the real-time failover pipeline in the UI:
  `Groq (Llama 3.3 70B) ➔ OpenRouter (DeepSeek R1 Free) ➔ Gemini (2.0 Flash) ➔ Hugging Face ➔ Local Synthesizer`
- **Built-in Local Autonomous Synthesizer**: Even with **0 API keys configured** or in air-gapped environments, Event Horizon harvests web results, extracts key entities, ranks sentences with TF-IDF salience, and generates a structured, cited research report with 100% reliability.

### 2. 🔍 Multi-Source Web Grounding
- **DuckDuckGo Instant Answers & HTML Engine**: Real-time web index results without tracking.
- **Wikipedia REST & OpenSearch API**: Encyclopedic background, entity definitions, and historical context.
- **arXiv Academic Search**: Preprints and scientific papers for research queries.
- **Deep Content Scraper**: Extracts key paragraphs from top organic pages for deep synthesis grounding.

### 3. 🎛️ 5 Specialized Search Modes
- ⚡ **Quick Answer**: Fast, concise synthesis with top takeaways.
- 🔬 **Deep Horizon Research**: Exhaustive multi-perspective breakdown, pros/cons, and implications.
- 📚 **Academic & Papers**: Scholarly tone, empirical findings, and arXiv preprint citations.
- 💻 **Code & Engineering**: Architecture explanations with syntax-highlighted code blocks.
- 📰 **Real-Time News**: Latest timeline and current developments.

### 4. 🔊 Cosmic Audio & Speech Synthesis
- **Procedural Web Audio FX**: Zero external audio files! Synthesizes cosmic warp sweeps, cascade switch chimes, and solar pulses dynamically using the browser's Web Audio API.
- **Text-To-Speech (TTS) Read Aloud**: Built-in voice player with Play, Pause, Stop, and speed adjustments (0.8x to 1.5x).

### 5. 🛠️ Productivity Tools
- **Interactive Grounded Citations `[1]`, `[2]`**: Clicking any citation jumps directly to and highlights the corresponding source card.
- **One-Click Code Copy**: Copy snippets with language detection.
- **Export Capabilities**:
  - 📄 Export to Markdown (`.md`)
  - 🖨️ Print / Save as PDF
  - 📋 Copy formatted response
  - 📦 Export search history as JSON
- **Search History & Bookmarks**: Stored locally in your browser with instant restore.
- **Voice Search Recognition**: Speak your queries directly using built-in speech recognition.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18 or higher recommended, fully compatible with Node.js v24+)
- No external npm packages required to install! Pure native Node.js and modern Web APIs.

### Running the App
1. Open terminal in the project directory:
   ```bash
   cd "d:\Anti Proj\EventHorizon-AI"
   ```
2. Start the server:
   ```bash
   npm start
   # or run directly:
   node server.js
   ```
   *(Or double-click `start.bat` on Windows!)*
3. Open your browser at:
   ```
   http://127.0.0.1:3000
   ```

---

## 🚀 Deployment

Event Horizon AI includes a zero-dependency Node.js backend (`server.js`) with live SSE streaming, so deploy it to a Node.js host rather than static-only hosting.

### Option 1: Vercel (Serverless + Static)
1. Import this repository in [Vercel](https://vercel.com) (automatically uses `vercel.json`, `public/`, and `api/` functions).
2. Optionally set `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, or `HUGGINGFACE_API_KEY` in Project Environment Variables.

### Option 2: One-Click Deploy on Render (Free Tier)
1. Fork or push this repo to GitHub.
2. In [Render](https://render.com), choose **New → Blueprint** and select this repository.
3. Render reads [`render.yaml`](./render.yaml) automatically and deploys with `node server.js`.
4. Optionally add `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, or `HUGGINGFACE_API_KEY` in the Environment tab (works with zero keys too).

### Option 3: Railway / Self-Hosted Node.js
- **Railway**: Connect the repo and run `npm start`.
- **Self-hosted**: Set `PORT` and `HOST=0.0.0.0`, then run `node server.js`.

---

## 🔑 Free AI API Keys (Optional)

Event Horizon AI functions right out of the box via free web search and its built-in Autonomous Extractive Synthesizer. To enable ultra-deep generative reasoning models, click **"API Keys"** in the top navigation bar or populate `.env`:

| Provider | Free Tier Limits | Where to Get Free Key | Recommended Free Model |
| :--- | :--- | :--- | :--- |
| **Groq Cloud** | ~30 req/min, 14.4k req/day free | [console.groq.com](https://console.groq.com) | `llama-3.3-70b-versatile` |
| **OpenRouter** | Free open models ($0.00/M) | [openrouter.ai/keys](https://openrouter.ai/keys) | `deepseek/deepseek-r1:free`, `meta-llama/llama-3.3-70b-instruct:free` |
| **Google Gemini** | 15 req/min free tier | [aistudio.google.com](https://aistudio.google.com) | `gemini-2.0-flash` |
| **Hugging Face** | Free serverless inference | [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) | `meta-llama/Llama-3.2-3B-Instruct` |
| **Local Ollama** | Unlimited, private, offline | [ollama.com](https://ollama.com) | `llama3.2` on `http://127.0.0.1:11434` |

---

## 📁 Project Architecture

```
d:\Anti Proj\EventHorizon-AI/
├── server.js                  # Node.js server (Static file server, /api/search, /api/test-provider, SSE streaming)
├── package.json               # ESM module package config
├── .env.example               # Template for optional API keys
├── start.bat                  # One-click Windows starter
├── README.md                  # Detailed documentation
├── lib/
│   ├── aiProviders.js         # Cascade failover engine & provider API connectors
│   ├── fallbackSynthesizer.js # Built-in zero-fail Autonomous Extractive Synthesizer
│   ├── webSearch.js           # Multi-engine search harvester (DuckDuckGo, Wikipedia, arXiv, scraper)
│   └── utils.js               # Helper functions & SSE utilities
└── public/
    ├── index.html             # Cosmic UI application layout
    ├── css/
    │   ├── main.css           # 3D layout, glassmorphism, wood trims, markdown formatting
    │   ├── theme-blackhole.css# Singularity accretion disk styling & smoked ebony wood
    │   └── theme-sun.css      # Solaris flare & polished rosewood trims
    └── js/
        ├── app.js             # Main frontend orchestrator
        ├── cosmicCanvas.js    # 3D spatial particle simulation (Black Hole vs Sun)
        ├── tilt3d.js          # Interactive 3D perspective tilt & specular glass glare
        ├── searchEngine.js    # Client SSE streaming & cascade state tracker
        ├── audioFX.js         # Procedural Web Audio API sound synthesizer
        ├── ttsVoice.js        # Web Speech API read aloud engine
        ├── markdownRenderer.js# Markdown, LaTeX math, and code syntax parser
        ├── historyManager.js  # Search history, bookmarks, and export formats
        └── settingsModal.js   # API key vault & live connection latency testing
```

---

## 🌌 License
MIT License. Built with cosmic precision by Antigravity.
