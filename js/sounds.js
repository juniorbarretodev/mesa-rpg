// Sons do portal: pacote retrô gerado por tools/audio/gerar_sons.py.
// Todo som passa por aqui e sai pelo canal de efeitos do motor de som
// (audio-engine.js), para que o mudo e os volumes valham em qualquer tela e
// em qualquer aparelho, inclusive iPhone.

import { MasterVolume, effectiveVolume } from './audio-prefs.js';
import { AudioEngine } from './audio-engine.js';

const BASE = '/sounds/retro';

// IDs disponíveis (iguais aos nomes de arquivo em public/sounds/retro)
const IDS = [
  'ui/clique', 'ui/confirmar', 'ui/erro', 'ui/notificacao', 'ui/abrir-modal', 'ui/fechar-modal',
  'ui/entrou-sala', 'ui/saiu-sala',
  'dados/rolar', 'dados/cair', 'dados/critico', 'dados/falha',
  'batalha/inicio', 'batalha/vitoria', 'batalha/seu-turno', 'batalha/proximo-turno',
  'batalha/nova-rodada', 'batalha/iniciativa',
  'combate/corte', 'combate/flecha', 'combate/impacto', 'combate/bloqueio', 'combate/hp-baixo',
  'morte/heroi', 'morte/inimigo', 'morte/monstro',
  'magia/fogo', 'magia/gelo', 'magia/trovao', 'magia/cura', 'magia/bencao', 'magia/veneno',
  'magia/arcana', 'magia/explosao',
  'status/atordoado', 'status/invisivel', 'status/sangramento', 'status/escudo',
  'mapa/token-colocar', 'mapa/token-remover', 'mapa/carregar'
];

// Palavras no nome da habilidade -> som da magia. A ordem importa:
// "bola de fogo" é fogo, "explosão de fogo" é explosão.
const SPELL_KEYWORDS = [
  ['magia/explosao', ['explos', 'detona', 'bomba']],
  ['magia/fogo',     ['fogo', 'chama', 'incend', 'ardent', 'brasa', 'fire']],
  ['magia/gelo',     ['gelo', 'congel', 'frio', 'glacial', 'nevasca', 'ice', 'frost']],
  ['magia/trovao',   ['raio', 'trov', 'relamp', 'eletric', 'tempest', 'thunder', 'lightning']],
  ['magia/cura',     ['cura', 'curar', 'regener', 'restaur', 'heal', 'vida']],
  ['magia/bencao',   ['benc', 'abenc', 'protec', 'sagrad', 'divin', 'luz', 'bless']],
  ['magia/veneno',   ['venen', 'acido', 'toxin', 'peste', 'poison']],
  ['combate/flecha', ['flecha', 'arco', 'disparo', 'tiro', 'besta', 'arrow']],
  ['combate/corte',  ['espada', 'golpe', 'corte', 'ataque', 'machad', 'adaga', 'lamina', 'investida', 'slash']]
];

// Status (nome em português, sem acento) -> som
const STATUS_SOUNDS = {
  envenenado: 'magia/veneno', veneno: 'magia/veneno',
  queimando: 'magia/fogo', queimado: 'magia/fogo',
  congelado: 'magia/gelo', paralizado: 'magia/gelo', paralisado: 'magia/gelo',
  abencoado: 'magia/bencao',
  atordoado: 'status/atordoado', assustado: 'status/atordoado',
  sangrando: 'status/sangramento',
  protegido: 'status/escudo', escudo: 'status/escudo',
  invisivel: 'status/invisivel', cego: 'status/invisivel'
};

const STORAGE_KEY = 'mesa-rpg-som';

const normalize = text => String(text || '')
  .toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

export const SoundManager = {
  sounds: {},
  muted: false,
  volume: 0.7,
  _toggles: new Set(),

  _bytes: {},     // id -> Promise<ArrayBuffer> (baixado uma vez)
  _buffers: {},   // id -> AudioBuffer (decodificado uma vez)

  init() {
    const prefs = loadPrefs();
    this.muted = Boolean(prefs.muted);
    if (typeof prefs.volume === 'number') this.volume = prefs.volume;
  },

  _channelGain() { return this.muted ? 0 : this.volume; },
  _applyGain() { AudioEngine.setGain(AudioEngine.effects, this._channelGain()); },

  _savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ muted: this.muted, volume: this.volume }));
    } catch (e) { /* navegação privada: só não lembra a escolha */ }
  },

  url(id) {
    return `${BASE}/${id}.mp3`;
  },

  // Baixa todos os sons (≈450 KB) para o primeiro toque não atrasar.
  preload() {
    if (typeof fetch === 'undefined') return;
    IDS.forEach(id => {
      this._bytes[id] ??= fetch(this.url(id)).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    });
  },

  async _buffer(id) {
    if (this._buffers[id]) return this._buffers[id];
    const ctx = AudioEngine.ensure();
    this._bytes[id] ??= fetch(this.url(id)).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    const bytes = await this._bytes[id];
    if (!ctx || !bytes) return null;
    // decodeAudioData "consome" o ArrayBuffer: decodifica uma cópia
    const buffer = await new Promise((resolve) => {
      try {
        const p = ctx.decodeAudioData(bytes.slice(0), resolve, () => resolve(null));
        p?.catch?.(() => resolve(null));
      } catch { resolve(null); }
    });
    if (buffer) this._buffers[id] = buffer;
    return buffer;
  },

  // Toca um som pelo ID, no canal de efeitos do motor de som
  play(id, { volume = 1 } = {}) {
    if (this.muted || !IDS.includes(id)) return;
    if (AudioEngine.available) {
      const ctx = AudioEngine.ensure();
      this._applyGain();
      const asked = performance.now();
      const start = (buffer) => {
        if (!buffer || ctx.state !== 'running') return;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = Math.max(0, Math.min(1, volume));
        src.connect(gain).connect(AudioEngine.effects);
        src.start();
      };
      if (ctx.state !== 'running') {
        // Primeiro toque da página: libera e toca se ainda fizer sentido (o
        // clique do próprio botão). Fora de um gesto o navegador recusa.
        AudioEngine.unlock().then(ok => {
          if (ok && performance.now() - asked < 400) this._buffer(id).then(start);
        });
        return;
      }
      const ready = this._buffers[id];
      if (ready) start(ready);
      else this._buffer(id).then(start);
      return;
    }
    // Navegador sem Web Audio: <audio> simples
    let base = this.sounds[id];
    if (!base) {
      base = new Audio(this.url(id));
      base.preload = 'auto';
      this.sounds[id] = base;
    }
    const audio = base.cloneNode();
    audio.volume = effectiveVolume(MasterVolume.value, this.volume, volume);
    audio.play().catch(() => { /* navegador bloqueia som antes do primeiro clique */ });
  },

  // ---------- Dados

  // Som de rolagem + resultado. Crítico e falha só contam no d20.
  playRoll(result = {}, { delay = 350 } = {}) {
    this.play('dados/rolar');
    setTimeout(() => this.playRollResult(result), delay);
  },

  playRollResult(result = {}) {
    const isD20 = /d20\b/i.test(result.notation || '');
    if (isD20 && result.isCritical) this.play('dados/critico');
    else if (isD20 && result.isFumble) this.play('dados/falha');
    else this.play('dados/cair');
  },

  // ---------- Combate e magias

  // Escolhe o som pelo nome da habilidade ("Bola de Fogo" -> fogo).
  soundForAbility(ability = {}) {
    if (ability.soundType && IDS.includes(ability.soundType)) return ability.soundType;
    const name = normalize(`${ability.name || ''} ${ability.soundType || ''}`);
    for (const [id, words] of SPELL_KEYWORDS) {
      if (words.some(w => name.includes(w))) return id;
    }
    return ability.manaCost ? 'magia/arcana' : 'combate/corte';
  },

  playAbility(ability) {
    this.play(this.soundForAbility(ability));
  },

  playStatus(name) {
    const id = STATUS_SOUNDS[normalize(name).trim()];
    if (id) this.play(id, { volume: 0.8 });
  },

  // Ajuste de HP: dano, cura, HP baixo e queda do herói.
  playHpChange(oldHp, newHp, hpMax) {
    if (newHp === oldHp) return;
    if (newHp <= 0 && oldHp > 0) return this.play('morte/heroi');
    if (newHp > oldHp) return this.play('magia/cura', { volume: 0.7 });
    this.play('combate/impacto');
    const limite = (hpMax || 1) * 0.25;
    if (newHp <= limite && oldHp > limite) {
      setTimeout(() => this.play('combate/hp-baixo'), 250);
    }
  },

  playDeath(type) {
    const id = { player: 'morte/heroi', enemy: 'morte/inimigo', monster: 'morte/monstro' }[type];
    this.play(id || 'morte/inimigo');
  },

  // ---------- Atalhos usados pelas telas

  playDiceRoll() { this.play('dados/rolar'); },
  playDiceLand() { this.play('dados/cair'); },
  playSpellCast(type) { this.playAbility({ name: type }); },
  playButtonClick() { this.play('ui/clique', { volume: 0.8 }); },
  playConfirm() { this.play('ui/confirmar'); },
  playError() { this.play('ui/erro'); },
  playNotification() { this.play('ui/notificacao'); },
  playBattleStart() { this.play('batalha/inicio'); },
  playVictory() { this.play('batalha/vitoria'); },
  playYourTurn() { this.play('batalha/seu-turno'); },
  playNextTurn() { this.play('batalha/proximo-turno', { volume: 0.8 }); },
  playNewRound() { this.play('batalha/nova-rodada'); },
  playInitiative() { this.play('batalha/iniciativa'); },
  playModalOpen() { this.play('ui/abrir-modal', { volume: 0.7 }); },
  playModalClose() { this.play('ui/fechar-modal', { volume: 0.7 }); },
  playPlayerJoined() { this.play('ui/entrou-sala'); },
  playPlayerLeft() { this.play('ui/saiu-sala'); },
  playTokenPlace() { this.play('mapa/token-colocar'); },
  playTokenRemove() { this.play('mapa/token-remover'); },
  playMapLoad() { this.play('mapa/carregar'); },

  // ---------- Mudo e volume (lembrados entre as páginas)

  toggleMute() {
    this.muted = !this.muted;
    this._applyGain();
    this._savePrefs();
    this._toggles.forEach(update => update());
    return this.muted;
  },

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    this._applyGain();
    this._savePrefs();
  },

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._applyGain();
    this._savePrefs();
    this._toggles.forEach(update => update());
  },

  // Liga um botão de som: mostra o estado e alterna ao clicar.
  bindToggle(button) {
    if (!button) return;
    const update = () => {
      button.textContent = this.muted ? 'Som: mudo' : 'Som: ligado';
      button.setAttribute('aria-pressed', String(!this.muted));
    };
    update();
    this._toggles.add(update);
    button.addEventListener('click', () => {
      this.toggleMute();
      if (!this.muted) this.playButtonClick();
    });
  }
};

SoundManager.init();
SoundManager.preload();
// Qualquer página com sons: o primeiro toque libera o áudio
if (typeof document !== 'undefined') AudioEngine.autoUnlock();
