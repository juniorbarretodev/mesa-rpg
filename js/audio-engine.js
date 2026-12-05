// Motor de som único do portal: música e efeitos passam pelo mesmo
// AudioContext (Web Audio API), com um volume geral e um volume por canal.
//
//   saída <- geral (MasterVolume) <- música (MusicPlayer)
//                                 <- efeitos (SoundManager)
//
// Por que um motor só? No iPhone/iPad o volume de um <audio> não pode ser
// mudado pelo site e cada <audio> novo precisa de um toque para tocar. Com Web
// Audio, um toque libera tudo e os volumes funcionam em qualquer aparelho.

import { MasterVolume } from './audio-prefs.js';

const listeners = new Set();
let unlockArmed = false;

export const AudioEngine = {
  ctx: null,
  out: null,        // volume geral
  music: null,      // canal da música
  effects: null,    // canal dos efeitos

  get available() { return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext); },
  get locked() { return !this.ctx || this.ctx.state !== 'running'; },

  ensure() {
    if (this.ctx) return this.ctx;
    if (!this.available) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.out = this.ctx.createGain();
    this.out.gain.value = MasterVolume.value;
    this.out.connect(this.ctx.destination);
    this.music = this.ctx.createGain();
    this.effects = this.ctx.createGain();
    this.music.connect(this.out);
    this.effects.connect(this.out);
    MasterVolume.onChange((v) => this.setGain(this.out, v));
    this.ctx.addEventListener?.('statechange', () => this._emit());
    return this.ctx;
  },

  // Muda um volume sem estalo
  setGain(node, value) {
    if (!node || !this.ctx) return;
    node.gain.cancelScheduledValues(this.ctx.currentTime);
    node.gain.setTargetAtTime(Math.max(0, value), this.ctx.currentTime, 0.03);
  },

  // Precisa ser chamado dentro de um toque, clique ou tecla
  unlock() {
    const ctx = this.ensure();
    if (!ctx) return Promise.resolve(false);
    // iPhone/iPad: toca mesmo com a chave do silencioso ligada (Safari 16.4+)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* sem suporte */ }
    if (ctx.state === 'running') return Promise.resolve(true);
    // Alguns Safari só liberam depois de tocar algo dentro do gesto
    try {
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start(0);
    } catch { /* tudo bem */ }
    return ctx.resume().then(() => { this._emit(); return ctx.state === 'running'; }).catch(() => false);
  },

  // Libera o som no primeiro gesto que funcionar e para de escutar depois.
  // Escuta vários tipos de gesto: no iPhone o "pointerdown" sozinho não basta.
  autoUnlock() {
    if (unlockArmed || typeof document === 'undefined') return;
    unlockArmed = true;
    const events = ['pointerup', 'touchend', 'click', 'keydown'];
    const tryUnlock = () => {
      this.unlock().then((ok) => {
        if (ok) events.forEach(ev => document.removeEventListener(ev, tryUnlock, true));
      });
    };
    events.forEach(ev => document.addEventListener(ev, tryUnlock, true));
    // A aba volta do segundo plano suspensa no celular: tenta de novo no próximo toque
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.ctx?.state !== 'running') {
        events.forEach(ev => document.addEventListener(ev, tryUnlock, true));
      }
    });
  },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  _emit() { listeners.forEach(fn => { try { fn(this); } catch (e) { console.warn(e); } }); }
};
