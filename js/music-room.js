// Música da mesa sincronizada: o mestre escolhe, todos ouvem no mesmo ponto.
//
// rooms/{sala}/music = { mode, fixed, battle, track, startedAt }
//   mode      'auto' (pelo mapa) | 'fixed' (uma faixa escolhida) | 'off'
//   battle    true: no modo automático, toca "Lâminas Cruzadas" durante a batalha
//             ("Fúria Ancestral" nos mapas de chefe: covil do dragão e cripta do lich)
//   track     a faixa que está tocando (ou null)
//   startedAt hora do servidor em que a faixa começou (para todos ouvirem juntos)
//
// O som é gerado no navegador de cada um: o banco guarda só essas poucas linhas.

import { ref, onValue, set, serverTimestamp } from 'firebase/database';
import { rtdb } from './firebase.js';
import { MusicPlayer, compiledTrack } from './music.js';
import { desiredTrack, loopPosition } from './music-core.js';
import { musicForMap, battleTrackForMap } from './assets.js';

export const MusicRoom = {
  code: null,
  isMaster: false,
  state: null,
  serverOffset: 0,
  mapUrl: null,
  loaded: false,
  _seen: new Set(),
  battleActive: false,
  _unsubs: [],
  _listeners: new Set(),

  attach(code, { isMaster = false } = {}) {
    this.detach();
    this.code = code;
    this.isMaster = isMaster;
    if (!rtdb || !code) return;
    this._unsubs.push(onValue(ref(rtdb, '.info/serverTimeOffset'), s => { this.serverOffset = s.val() || 0; }));
    this._unsubs.push(onValue(ref(rtdb, `rooms/${code}/music`), s => this._apply(s.val())));
    if (isMaster) {
      this._unsubs.push(onValue(ref(rtdb, `rooms/${code}/map/imageUrl`), s => {
        this.mapUrl = s.val();
        this._seen.add('map');
        this._sync();
      }));
      this._unsubs.push(onValue(ref(rtdb, `rooms/${code}/battleState/active`), s => {
        this.battleActive = Boolean(s.val());
        this._seen.add('battle');
        this._sync();
      }));
    }
  },

  detach() {
    this._unsubs.forEach(u => u());
    this._unsubs = [];
    this.loaded = false;
    this._seen = new Set();
    this.state = null;
    MusicPlayer.stop();
  },

  // Todos: toca o que o banco manda, no ponto certo do loop
  _apply(data) {
    this.loaded = true;
    this._seen.add('music');
    this.state = data || null;
    const track = data?.track && compiledTrack(data.track);
    if (!track) {
      MusicPlayer.stop();
    } else {
      const position = loopPosition(Number(data.startedAt), Date.now() + this.serverOffset, track.duration);
      MusicPlayer.play(data.track, { position });
    }
    this._listeners.forEach(fn => fn(this.state));
    this._sync();
  },

  onChange(fn) { this._listeners.add(fn); fn(this.state); return () => this._listeners.delete(fn); },

  get settings() {
    const s = this.state || {};
    return { mode: s.mode || 'auto', fixed: s.fixed || null, battle: s.battle !== false };
  },

  get mapTrack() { return musicForMap(this.mapUrl); },

  // Mestre: recalcula a faixa e grava só se mudou
  async _sync(changes = {}) {
    // Só grava depois de ler a música, o mapa e a batalha atuais: assim recarregar
    // a página do mestre não apaga um modo fixo nem reinicia a música de todos
    if (!this.isMaster || !this.code || this._seen.size < 3) return;
    const next = { ...this.settings, ...changes };
    const track = desiredTrack({
      mode: next.mode, fixed: next.fixed, mapTrack: this.mapTrack,
      battleActive: this.battleActive, battleMusic: next.battle,
      battleTrack: battleTrackForMap(this.mapUrl)
    });
    const cur = this.state || {};
    const same = cur.track === track && cur.mode === next.mode
      && (cur.fixed || null) === next.fixed && (cur.battle !== false) === next.battle;
    if (same && this.state) return;
    await set(ref(rtdb, `rooms/${this.code}/music`), {
      mode: next.mode,
      fixed: next.fixed,
      battle: next.battle,
      track,
      // mesma faixa continua de onde estava; faixa nova começa do início
      startedAt: cur.track === track && cur.startedAt ? cur.startedAt : serverTimestamp()
    });
  },

  setMode(mode, fixed = null) { return this._sync({ mode, fixed: mode === 'fixed' ? fixed : null }); },
  setBattleMusic(on) { return this._sync({ battle: Boolean(on) }); }
};
