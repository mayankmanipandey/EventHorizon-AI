/**
 * ========================================================
 * EVENT HORIZON AI - TEXT-TO-SPEECH READOUT ENGINE
 * Built on Web Speech API with rate control and play/pause
 * ========================================================
 */

export class CosmicTTS {
  constructor() {
    this.synth = window.speechSynthesis || null;
    this.utterance = null;
    this.isPlaying = false;
    this.isPaused = false;
    this.rate = 1.0;
    this.voice = null;

    if (this.synth) {
      this.initVoice();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.initVoice();
      }
    }
  }

  initVoice() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    // Prefer natural sounding English voices
    const preferred = voices.find(v => 
      v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Premium'))
    ) || voices.find(v => v.lang.startsWith('en')) || voices[0];
    this.voice = preferred;
  }

  cleanTextForSpeech(text) {
    if (!text) return '';
    return text
      .replace(/\[\d+\]/g, '') // remove citation numbers [1]
      .replace(/```[\s\S]*?```/g, 'Code block omitted for speech.') // omit code blocks
      .replace(/#{1,6}\s+/g, '') // remove markdown headers
      .replace(/\*{1,3}/g, '') // remove bold/italic marks
      .replace(/`([^`]+)`/g, '$1') // inline code
      .replace(/>\s+/g, '') // blockquotes
      .replace(/https?:\/\/\S+/g, '') // remove raw URLs
      .trim();
  }

  speak(text, onStateChange = () => {}) {
    if (!this.synth) {
      alert('Speech synthesis is not supported on this browser.');
      return;
    }

    this.stop();

    const clean = this.cleanTextForSpeech(text);
    if (!clean) return;

    this.utterance = new SpeechSynthesisUtterance(clean);
    if (this.voice) this.utterance.voice = this.voice;
    this.utterance.rate = this.rate;

    this.utterance.onstart = () => {
      this.isPlaying = true;
      this.isPaused = false;
      onStateChange({ isPlaying: true, isPaused: false });
    };

    this.utterance.onend = () => {
      this.isPlaying = false;
      this.isPaused = false;
      onStateChange({ isPlaying: false, isPaused: false });
    };

    this.utterance.onerror = () => {
      this.isPlaying = false;
      this.isPaused = false;
      onStateChange({ isPlaying: false, isPaused: false });
    };

    this.synth.speak(this.utterance);
  }

  pause(onStateChange = () => {}) {
    if (this.synth && this.isPlaying && !this.isPaused) {
      this.synth.pause();
      this.isPaused = true;
      onStateChange({ isPlaying: true, isPaused: true });
    }
  }

  resume(onStateChange = () => {}) {
    if (this.synth && this.isPlaying && this.isPaused) {
      this.synth.resume();
      this.isPaused = false;
      onStateChange({ isPlaying: true, isPaused: false });
    }
  }

  stop(onStateChange = () => {}) {
    if (this.synth) {
      this.synth.cancel();
      this.isPlaying = false;
      this.isPaused = false;
      onStateChange({ isPlaying: false, isPaused: false });
    }
  }

  setRate(rate) {
    this.rate = parseFloat(rate) || 1.0;
  }
}
