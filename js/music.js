// Sintetizador 8-bit da trilha sonora: imita os canais de um console antigo
// (duas ondas de pulso, uma triangular e ruído) com a Web Audio API.
// As faixas ficam em js/music-tracks.js; nada de arquivo de áudio.
//
//   MusicPlayer.play('taverna', { position: 12.5 })   // segundos dentro do loop
//   MusicPlayer.stop()
//   renderTrack('floresta', 30)                        // AudioBuffer (prévia/teste)

import { compileTrack, firstStep, midiToFreq } from './music-core.js';
import { TRACK_BY_ID } from './music-tracks.js';

const LOOKAHEAD = 0.25;     // segundos agendados à frente
const TICK_MS = 60;         // intervalo do agendador
const FADE = 1.2;           // troca de música (segundos)
const MUSIC_LEVEL = 0.32;   // a música fica abaixo dos efeitos
const PREFS_KEY = 'mesa-rpg-musica';

const compiled = new Map();
export function compiledTrack(id) {
  if (!TRACK_BY_ID[id]) return null;
  if (!compiled.has(id)) compiled.set(id, compileTrack(TRACK_BY_ID[id]));
  return compiled.get(id);
}

// ---------- Timbres (cache por contexto de áudio)

const waveCache = new WeakMap();
function pulseWave(ctx, duty) {
  let byDuty = waveCache.get(ctx);
  if (!byDuty) waveCache.set(ctx, byDuty = {});
  if (byDuty[duty]) return byDuty[duty];
  // Série de Fourier da onda de pulso, limitada para não chiar
  const n = 48;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let i = 1; i < n; i++) real[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
  return (byDuty[duty] = ctx.createPeriodicWave(real, imag));
}

const noiseCache = new WeakMap();
function noiseBuffer(ctx) {
  if (noiseCache.has(ctx)) return noiseCache.get(ctx);
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Ruído de registrador de deslocamento, como nos consoles antigos
  let lfsr = 1;
  for (let i = 0; i < data.length; i++) {
    const bit = (lfsr ^ (lfsr >> 1)) & 1;
    lfsr = (lfsr >> 1) | (bit << 14);
    data[i] = (lfsr & 1) ? 0.9 : -0.9;
  }
  noiseCache.set(ctx, buf);
  return buf;
}

const DUTY = { pulse12: 0.125, pulse25: 0.25, pulse50: 0.5 };

function playNote(ctx, out, voice, midi, time, dur) {
  const osc = ctx.createOscillator();
  if (voice.wave === 'triangle') osc.type = 'triangle';
  else osc.setPeriodicWave(pulseWave(ctx, DUTY[voice.wave] || 0.5));
  osc.frequency.setValueAtTime(midiToFreq(midi), time);

  const g = ctx.createGain();
  const peak = voice.vol ?? 0.3;
  const env = voice.env || 'sustain';
  g.gain.setValueAtTime(0.0001, time);
  if (env === 'pluck') {
    g.gain.linearRampToValueAtTime(peak, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, time + Math.min(dur + 0.4, 1.4));
  } else if (env === 'pad') {
    const attack = Math.min(0.25, dur * 0.4);
    g.gain.linearRampToValueAtTime(peak * 0.85, time + attack);
    g.gain.setValueAtTime(peak * 0.85, time + dur);
    g.gain.linearRampToValueAtTime(0.0001, time + dur + 0.35);
  } else {
    g.gain.linearRampToValueAtTime(peak, time + 0.008);
    g.gain.linearRampToValueAtTime(peak * 0.7, time + 0.09);
    g.gain.setValueAtTime(peak * 0.7, time + dur);
    g.gain.linearRampToValueAtTime(0.0001, time + dur + 0.06);
  }

  // Vibrato suave nas notas longas
  if (voice.vib && dur > 0.3) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.2;
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(12 * voice.vib, time + Math.min(0.35, dur));
    lfo.connect(depth).connect(osc.detune);
    lfo.start(time);
    lfo.stop(time + dur + 0.5);
  }

  osc.connect(g).connect(out);
  osc.start(time);
  osc.stop(time + dur + (env === 'pluck' ? 1.5 : 0.5));
}

function noiseHit(ctx, out, time, { vol, dur, type, freq, q = 1, attack = 0.002 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(vol, time + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, time + attack + dur);
  src.connect(filter).connect(g).connect(out);
  src.start(time, Math.random() * 0.5);
  src.stop(time + attack + dur + 0.05);
}

function toneHit(ctx, out, time, { vol, from, to, dur, wave = 'triangle' }) {
  const osc = ctx.createOscillator();
  if (DUTY[wave]) osc.setPeriodicWave(pulseWave(ctx, DUTY[wave])); else osc.type = wave;
  osc.frequency.setValueAtTime(from, time);
  osc.frequency.exponentialRampToValueAtTime(to, time + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, time);
  g.gain.exponentialRampToValueAtTime(0.0005, time + dur);
  osc.connect(g).connect(out);
  osc.start(time);
  osc.stop(time + dur + 0.05);
}

function playDrum(ctx, out, kind, time, vol) {
  switch (kind) {
    case 'k': toneHit(ctx, out, time, { vol: vol * 1.2, from: 150, to: 42, dur: 0.16 }); break;
    case 's':
      noiseHit(ctx, out, time, { vol: vol * 0.55, dur: 0.12, type: 'bandpass', freq: 1900, q: 0.8 });
      toneHit(ctx, out, time, { vol: vol * 0.4, from: 220, to: 160, dur: 0.06 });
      break;
    case 'h': noiseHit(ctx, out, time, { vol: vol * 0.25, dur: 0.035, type: 'highpass', freq: 7500 }); break;
    case 'd': toneHit(ctx, out, time, { vol: vol * 0.5, from: 700, to: 1900, dur: 0.07, wave: 'sine' }); break;
    case 'w': noiseHit(ctx, out, time, { vol: vol * 0.35, dur: 1.6, type: 'lowpass', freq: 500, attack: 0.9 }); break;
    case 'b':
      toneHit(ctx, out, time, { vol: vol * 0.45, from: 523, to: 520, dur: 3.5, wave: 'sine' });
      toneHit(ctx, out, time, { vol: vol * 0.15, from: 1318, to: 1310, dur: 2, wave: 'sine' });
      break;
    case 'f':
      toneHit(ctx, out, time, { vol: vol * 0.35, from: 170, to: 120, dur: 0.07, wave: 'pulse25' });
      toneHit(ctx, out, time + 0.09, { vol: vol * 0.3, from: 160, to: 110, dur: 0.08, wave: 'pulse25' });
      break;
    case 'c': noiseHit(ctx, out, time, { vol: vol * 0.22, dur: 0.02, type: 'highpass', freq: 3000 }); break;
  }
}

// ---------- Uma faixa tocando: vozes, eco e agendador

class TrackSession {
  constructor(ctx, destination, track) {
    this.ctx = ctx;
    this.track = track;
    this.output = ctx.createGain();
    this.output.connect(destination);

    const echo = TRACK_BY_ID[track.id].echo;
    if (echo) {
      this.echoIn = ctx.createGain();
      const delay = ctx.createDelay(4);
      delay.delayTime.value = echo.steps * track.stepDur;
      const feedback = ctx.createGain();
      feedback.gain.value = echo.feedback;
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 2200;
      const wet = ctx.createGain();
      wet.gain.value = echo.mix;
      this.echoIn.connect(delay).connect(tone).connect(feedback).connect(delay);
      tone.connect(wet).connect(this.output);
    }

    this.voices = track.voices.map(v => {
      const bus = ctx.createGain();
      bus.connect(this.output);
      if (v.echo && this.echoIn) bus.connect(this.echoIn);
      const byStep = new Map();
      v.events.forEach(e => byStep.set(e.step, e));
      return { v, bus, byStep };
    });
  }

  scheduleStep(step, time) {
    const { stepDur } = this.track;
    for (const { v, bus, byStep } of this.voices) {
      const e = byStep.get(step);
      if (!e) continue;
      if (e.drum) playDrum(this.ctx, bus, e.drum, time, v.vol ?? 0.4);
      else playNote(this.ctx, bus, v, e.midi, time, e.len * stepDur * 0.94);
    }
  }

  // Agenda tudo de uma vez (para gravar a prévia)
  scheduleUntil(seconds, start = 0) {
    const { stepDur, totalSteps } = this.track;
    for (let i = 0; i * stepDur < seconds; i++) this.scheduleStep(i % totalSteps, start + i * stepDur);
  }

  start(position = 0) {
    const { stepDur, totalSteps } = this.track;
    const first = firstStep(position, stepDur, totalSteps);
    this.nextStep = first.step;
    this.nextTime = this.ctx.currentTime + 0.05 + first.wait;
    this.output.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.output.gain.linearRampToValueAtTime(1, this.ctx.currentTime + FADE);
    const tick = () => {
      while (this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
        this.scheduleStep(this.nextStep, this.nextTime);
        this.nextStep = (this.nextStep + 1) % totalSteps;
        this.nextTime += stepDur;
      }
    };
    tick();
    this.timer = setInterval(tick, TICK_MS);
  }

  stop(fade = FADE) {
    clearInterval(this.timer);
    const t = this.ctx.currentTime;
    this.output.gain.cancelScheduledValues(t);
    this.output.gain.setValueAtTime(this.output.gain.value, t);
    this.output.gain.linearRampToValueAtTime(0.0001, t + fade);
    setTimeout(() => this.output.disconnect(), (fade + 2) * 1000);
  }
}

// ---------- Prévia gravada (OfflineAudioContext): usada pelos testes e prévias

export async function renderTrack(id, seconds = 30, sampleRate = 22050) {
  const track = compiledTrack(id);
  if (!track) throw new Error(`Faixa desconhecida: ${id}`);
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * sampleRate), sampleRate);
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.8, 0);
  master.gain.setValueAtTime(0.8, Math.max(0, seconds - 2));
  master.gain.linearRampToValueAtTime(0.0001, seconds);
  master.connect(ctx.destination);
  new TrackSession(ctx, master, track).scheduleUntil(seconds - 0.5);
  return ctx.startRendering();
}

// ---------- Tocador da página

function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch { return {}; }
}

export const MusicPlayer = {
  ctx: null,
  master: null,
  session: null,
  trackId: null,
  wanted: null,          // { id, position, at } pedido enquanto o navegador não libera o som
  enabled: loadPrefs().enabled !== false,
  volume: typeof loadPrefs().volume === 'number' ? loadPrefs().volume : 0.6,
  _listeners: new Set(),

  _ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume * MUSIC_LEVEL;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  },

  // O navegador só deixa tocar som depois de um clique ou tecla na página
  unlock() {
    const ctx = this._ensure();
    if (!ctx) return;
    const resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    resume.then(() => this._resumeWanted()).catch(() => {});
  },

  get locked() { return !this.ctx || this.ctx.state !== 'running'; },

  play(id, { position = 0 } = {}) {
    if (!compiledTrack(id)) return this.stop();
    this.wanted = { id, position, at: performance.now() };
    this._emit();
    if (!this.enabled) return;
    const ctx = this._ensure();
    if (!ctx || ctx.state !== 'running') return; // toca quando a página for liberada
    this._start(id, position);
  },

  _resumeWanted() {
    if (!this.wanted || !this.enabled || this.locked) return this._emit();
    const { id, position, at } = this.wanted;
    const track = compiledTrack(id);
    const elapsed = (performance.now() - at) / 1000;
    this._start(id, (position + elapsed) % track.duration);
  },

  _start(id, position) {
    if (this.session && this.trackId === id) return this._emit();
    this.session?.stop();
    this.trackId = id;
    this.session = new TrackSession(this.ctx, this.master, compiledTrack(id));
    this.session.start(position);
    this._emit();
  },

  stop() {
    this.wanted = null;
    this.session?.stop();
    this.session = null;
    this.trackId = null;
    this._emit();
  },

  setEnabled(on) {
    this.enabled = Boolean(on);
    this._save();
    if (!this.enabled) {
      this.session?.stop();
      this.session = null;
      this.trackId = null;
      this._emit();
    } else {
      this.unlock();
    }
  },

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v)));
    if (this.master) this.master.gain.setTargetAtTime(this.volume * MUSIC_LEVEL, this.ctx.currentTime, 0.05);
    this._save();
  },

  _save() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ enabled: this.enabled, volume: this.volume })); } catch { /* sem armazenamento */ }
  },

  onChange(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); },
  _emit() { this._listeners.forEach(fn => { try { fn(this); } catch (e) { console.warn(e); } }); },

  // Botão "Música" + volume no cabeçalho. Também libera o som no primeiro clique da página.
  bindControls(button, range) {
    const label = () => {
      if (!button) return;
      const name = this.wanted ? TRACK_BY_ID[this.wanted.id]?.name : null;
      button.textContent = !this.enabled ? '♪ Música: desligada'
        : (this.wanted && this.locked) ? '♪ Toque para ouvir'
        : '♪ Música: ligada';
      button.title = name ? `Tocando: ${name}` : 'Sem música agora';
      button.setAttribute('aria-pressed', String(this.enabled));
    };
    this.onChange(label);
    label();
    let unlockingClick = false;
    button?.addEventListener('click', (e) => {
      e.stopPropagation();
      // O clique que liberou o som só libera: não desliga a música logo em seguida
      if (unlockingClick || (this.enabled && this.wanted && this.locked)) { unlockingClick = false; return this.unlock(); }
      this.setEnabled(!this.enabled);
      label();
    });
    if (range) {
      range.value = String(Math.round(this.volume * 100));
      range.addEventListener('input', () => this.setVolume(Number(range.value) / 100));
    }
    const first = (e) => {
      if (this.enabled && this.wanted && this.locked && button?.contains(e.target)) {
        unlockingClick = true;
        setTimeout(() => { unlockingClick = false; }, 1000);
      }
      this.unlock();
      label();
    };
    document.addEventListener('pointerdown', first, { once: true, capture: true });
    document.addEventListener('keydown', first, { once: true, capture: true });
  }
};
