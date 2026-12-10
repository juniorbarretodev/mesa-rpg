// Combate na mesa: a chamada de iniciativa e a ordem dos turnos, iguais para
// o mestre e para os jogadores. Tudo fica em rooms/{sala}/battleState e cada
// mudança passa por uma transação, então dois cliques ao mesmo tempo não se
// atropelam. As regras do jogo estão em combat-core.js (funções puras).
//
//   CombatSystem.attach(code, { isMaster, panel })
//   CombatSystem.call()            mestre: chama a iniciativa
//   CombatSystem.rollMine()        jogador: rola a própria iniciativa na sua vez
//   CombatSystem.begin()           mestre: encerra a chamada e começa os turnos
//   CombatSystem.endTurn()         quem está na vez (ou o mestre): passa a vez
//   CombatSystem.end()             mestre: encerra o combate

import { ref, onValue, runTransaction, set, get } from 'firebase/database';
import { collection, getDocs } from 'firebase/firestore';
import { rtdb, db } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';
import { MapSystem } from './map.js';
import { ChatSystem } from './chat.js';
import { SoundManager } from './sounds.js';
import { DiceTray } from './dice-tray.js';
import { modifier, formatMod } from './character.js';
import { escapeHtml } from './utils.js';
import {
  PHASES, d20, createCombat, recordRoll, canRoll, beginTurns, advanceTurn, canEndTurn,
  removeEntry, addEntry, displayOrder, isRolled
} from './combat-core.js';

const NPC_TYPES = ['enemy', 'npc', 'friendly'];
const uid = () => AuthSystem.currentUser?.uid;

export const CombatSystem = {
  state: null,
  code: null,
  isMaster: false,
  panel: null,
  _listeners: new Set(),
  _unsub: null,
  _busy: false,
  _rollingInit: false,

  attach(code, { isMaster = false, panel = null } = {}) {
    this.code = code;
    this.isMaster = isMaster;
    this.panel = panel;
    if (panel) {
      panel.addEventListener('click', (e) => this._onClick(e));
    }
    let first = true;
    this._unsub = onValue(ref(rtdb, `rooms/${code}/battleState`), (snap) => {
      const prev = this.state;
      const raw = snap.val();
      this.state = raw?.active ? raw : null;
      if (!first) this._sounds(prev, this.state);
      first = false;
      this.render();
      this._listeners.forEach(fn => fn(this.state));
    });
  },

  onChange(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); },

  detach() {
    this._unsub?.();
    this._unsub = null;
    this.state = null;
  },

  // ---------- Leitura rápida para o resto da mesa

  get active() { return !!this.state?.active; },
  get inTurns() { return this.state?.phase === PHASES.TURNS; },
  entry(id) { return this.state?.entries?.[id] || null; },
  nameOf(id) { return this.entry(id)?.name || '—'; },
  isMyTurn() { return this.inTurns && this.state.turn === uid(); },
  // Fora de combate qualquer um age; nos turnos, só quem está na vez
  canAct(id = uid()) { return !this.inTurns || this.state.turn === id || this.isMaster; },

  // ---------- Mudanças (sempre por transação)

  // fn(estadoAtual) -> novo estado, ou null para não mudar nada.
  // Devolve o estado gravado, ou null se não mudou.
  async _mutate(fn) {
    let applied = null;
    const result = await runTransaction(ref(rtdb, `rooms/${this.code}/battleState`), (cur) => {
      applied = null;
      const current = cur?.active ? cur : null;
      const next = fn(current);
      if (!next) return cur === null ? null : undefined; // undefined = desiste
      applied = next;
      return next;
    });
    return result.committed && applied ? applied : null;
  },

  async _once(path) {
    return (await get(ref(rtdb, `rooms/${this.code}/${path}`))).val();
  },

  // Jogadores presentes com ficha na mesa: nome do personagem e Destreza
  async _players() {
    const [snap, presence, masterId] = await Promise.all([
      getDocs(collection(db, 'sheets', this.code, 'players')),
      this._once('presence'),
      this._once('masterId')
    ]);
    const out = [];
    snap.forEach((d) => {
      const s = d.data();
      if (d.id === masterId || d.id === RoomSystem.currentRoom?.masterId) return;
      if (presence && !presence[d.id]) return; // só quem está na mesa agora
      out.push({
        id: d.id,
        name: s.name || presence?.[d.id]?.nick || 'Jogador',
        mod: modifier(s.attributes?.des),
        avatarUrl: s.avatarUrl || ''
      });
    });
    return out;
  },

  // NPCs visíveis no tabuleiro; o modificador vem do card do NPC
  _npcs() {
    const cards = Object.values(window.MasterSystem?.npcCards || {});
    return Object.values(MapSystem.tokens || {})
      .filter(t => t && NPC_TYPES.includes(t.type) && t.visible !== false)
      .map(t => {
        const card = cards.find(c => c.id === t.npcCardId) || cards.find(c => c.name === t.name);
        return { id: t.id, name: t.name, mod: Number(card?.initMod) || 0, avatarUrl: t.imageUrl || t.avatarUrl || '' };
      });
  },

  async call() {
    if (!this.isMaster || this.active) return;
    const [players, npcs] = [await this._players(), this._npcs()];
    if (!players.length && !npcs.length) {
      alert('Ninguém para o combate: ponha NPCs no mapa ou espere os jogadores entrarem.');
      return;
    }
    const s = await this._mutate((cur) => cur ? null : createCombat({ players, npcs }));
    if (!s) return;
    const npcLine = npcs.length
      ? ' ' + Object.values(s.entries).filter(e => e.type === 'npc').map(e => `${e.name} ${e.total}`).join(', ') + '.'
      : '';
    await ChatSystem.sendMessage(
      `⚔️ **Iniciativa!** NPCs já rolaram.${npcLine}${s.rollTurn ? ` Primeiro a rolar: **${s.entries[s.rollTurn].name}**.` : ''}`,
      'initiative');
  },

  async rollMine() {
    const me = uid();
    if (!canRoll(this.state, me) || this._busy) return;
    this._busy = true;
    this.render();
    try {
      const e = this.entry(me);
      this._rollingInit = true;
      const result = await DiceTray.roll(`1d20${e.mod ? formatMod(e.mod) : ''}`, { context: 'Iniciativa', mode: 'normal' });
      this._rollingInit = false;
      const raw = result?.groups?.[0]?.rolls?.[0];
      if (raw) await this._record(me, raw);
    } finally {
      this._rollingInit = false;
      this._busy = false;
      this.render();
    }
  },

  // Um d20 rolado na bandeja na sua vez de rolar também vale
  acceptTrayRoll(result) {
    if (this._rollingInit || !canRoll(this.state, uid())) return;
    const g = result?.groups;
    if (g?.length === 1 && g[0].sides === 20 && g[0].count === 1) this._record(uid(), g[0].rolls[0]);
  },

  async rollFor(id) {
    if (!this.isMaster || !canRoll(this.state, id, { isMaster: true })) return;
    await this._record(id, d20(), { isMaster: true, by: 'mestre' });
  },

  async _record(id, roll, opts = {}) {
    const s = await this._mutate((cur) => recordRoll(cur, id, roll, opts));
    if (!s) return;
    const e = s.entries[id];
    const who = opts.by === 'mestre' ? `O mestre rolou por **${e.name}**` : `**${e.name}** rolou`;
    const next = s.rollTurn ? ` Agora é a vez de **${s.entries[s.rollTurn].name}**.` : ' Todos rolaram: o mestre começa o combate.';
    await ChatSystem.sendMessage(`🎲 ${who} iniciativa: ${roll} ${formatMod(e.mod)} = **${e.total}**.${next}`, 'initiative');
  },

  async begin() {
    if (!this.isMaster) return;
    const s = await this._mutate((cur) => beginTurns(cur));
    if (!s) return;
    const list = s.order.map((id, i) => `${i + 1}. ${s.entries[id].name} (${s.entries[id].total})`).join(' · ');
    await ChatSystem.sendMessage(`⚔️ **Combate!** Ordem: ${list}. Começa **${s.entries[s.turn].name}**.`, 'system');
  },

  async endTurn() {
    const me = uid();
    const expected = this.state?.turn;
    if (!canEndTurn(this.state, me, { isMaster: this.isMaster }) || this._busy) return;
    this._busy = true;
    this.render();
    try {
      const s = await this._mutate((cur) =>
        canEndTurn(cur, me, { isMaster: this.isMaster }) ? advanceTurn(cur, { expectedTurn: expected }) : null);
      if (s) {
        const round = s.round > (this.state?.round || 0) && s.turn === s.order[0] ? ` **Rodada ${s.round}.**` : '';
        await ChatSystem.sendMessage(`⏭️${round} Vez de **${s.entries[s.turn].name}**.`, 'initiative');
      }
    } finally {
      this._busy = false;
      this.render();
    }
  },

  async remove(id) {
    if (!this.isMaster || !this.entry(id)) return;
    await this._mutate((cur) => cur ? removeEntry(cur, id) : null);
  },

  // Põe no combate quem apareceu depois: NPC revelado no mapa, jogador que chegou
  async addMissing() {
    if (!this.isMaster || !this.active) return;
    const players = await this._players();
    const fresh = [...this._npcs().map(n => ({ ...n, type: 'npc' })), ...players.map(p => ({ ...p, type: 'player' }))]
      .filter(p => !this.entry(p.id));
    if (!fresh.length) return;
    const s = await this._mutate((cur) => cur ? fresh.reduce((st, p) => addEntry(st, p), cur) : null);
    if (s) await ChatSystem.sendMessage(`➕ Entraram no combate: ${fresh.map(p => `**${s.entries[p.id]?.name}**`).join(', ')}.`, 'initiative');
  },

  async end() {
    if (!this.isMaster || !this.active) return;
    await set(ref(rtdb, `rooms/${this.code}/battleState`), null);
    await ChatSystem.sendMessage('🏁 **Combate encerrado.**', 'system');
  },

  // ---------- Sons: saem das mudanças de estado, em todas as telas

  _sounds(prev, s) {
    const me = uid();
    if (!prev && s) return SoundManager.playInitiative();
    if (prev && !s) return SoundManager.playVictory();
    if (!s) return;
    if (prev.phase === PHASES.INITIATIVE && s.phase === PHASES.TURNS) {
      SoundManager.playBattleStart();
      if (s.turn === me) setTimeout(() => SoundManager.playYourTurn(), 1100);
      return;
    }
    if (s.phase === PHASES.INITIATIVE && s.rollTurn !== prev.rollTurn && s.rollTurn === me) {
      return SoundManager.playYourTurn();
    }
    if (s.phase === PHASES.TURNS && s.turn !== prev.turn) {
      if ((s.round || 1) > (prev.round || 1)) SoundManager.playNewRound();
      if (s.turn === me) setTimeout(() => SoundManager.playYourTurn(), s.round > prev.round ? 700 : 0);
      else if (s.round === prev.round) SoundManager.playNextTurn();
    }
  },

  // ---------- Painel (o mesmo para mestre e jogador)

  render() {
    const panel = this.panel;
    if (!panel) return;
    const s = this.state;
    panel.hidden = !s;
    document.body.classList.toggle('in-combat', !!s);
    if (!s) { panel.innerHTML = ''; return; }

    const me = uid();
    const turns = s.phase === PHASES.TURNS;
    const list = displayOrder(s);
    const head = turns
      ? `<span class="combat-round">Rodada ${s.round || 1}</span>
         <span class="combat-now">${s.turn === me ? '<b>Sua vez!</b> Faça sua ação e passe a vez.' : `Vez de <b>${escapeHtml(this.nameOf(s.turn))}</b>`}</span>`
      : `<span class="combat-round">Iniciativa</span>
         <span class="combat-now">${s.rollTurn
            ? (s.rollTurn === me ? '<b>Sua vez de rolar!</b>' : `Esperando <b>${escapeHtml(this.nameOf(s.rollTurn))}</b> rolar`)
            : 'Todos rolaram. O mestre começa o combate.'}</span>`;

    panel.innerHTML = `
      <div class="combat-head">
        <h2 class="combat-title"><img class="ui-icon" src="/img/ui/markers/batalha.png" alt="">${head}</h2>
        <div class="combat-actions">${this._actionsHtml(s, me)}</div>
      </div>
      <ol class="combat-order" aria-label="${turns ? 'Ordem dos turnos' : 'Ordem da iniciativa'}">
        ${list.map((e, i) => this._entryHtml(s, e, i, me)).join('')}
      </ol>`;
  },

  _actionsHtml(s, me) {
    const busy = this._busy ? ' disabled' : '';
    const out = [];
    if (s.phase === PHASES.INITIATIVE) {
      if (canRoll(s, me)) {
        const mod = this.entry(me)?.mod || 0;
        out.push(`<button class="btn btn-primary combat-roll" data-act="roll"${busy}><img class="dice-icon" src="/img/ui/dice/d20.png" alt=""> Rolar iniciativa (1d20${mod ? formatMod(mod) : ''})</button>`);
      }
      if (this.isMaster) {
        if (s.rollTurn) out.push(`<button class="btn btn-secondary btn-sm" data-act="roll-for" data-id="${escapeHtml(s.rollTurn)}" title="Para quem não está respondendo">Rolar por ${escapeHtml(this.nameOf(s.rollTurn))}</button>`);
        out.push(`<button class="btn btn-success btn-sm" data-act="begin">Começar combate</button>`);
      }
    } else {
      if (s.turn === me) out.push(`<button class="btn btn-warning combat-end-turn" data-act="end-turn"${busy}><img class="ui-icon ui-icon-sm" src="/img/ui/markers/turno.png" alt=""> Fim do turno</button>`);
      if (this.isMaster && this.entry(s.turn)?.type === 'npc') {
        out.push(`<button class="btn btn-danger combat-act" data-act="act-as" data-id="${escapeHtml(s.turn)}">⚔️ Agir com ${escapeHtml(this.nameOf(s.turn))}</button>`);
      }
      if (s.turn !== me && this.isMaster) out.push(`<button class="btn btn-warning btn-sm" data-act="end-turn"${busy}>Passar a vez${this.entry(s.turn)?.type === 'npc' ? ` de ${escapeHtml(this.nameOf(s.turn))}` : ''}</button>`);
    }
    if (this.isMaster) {
      out.push(`<button class="btn btn-secondary btn-sm" data-act="add" title="NPCs revelados no mapa e jogadores que chegaram">+ Quem chegou</button>`);
      out.push(`<button class="btn btn-danger btn-sm" data-act="end">Encerrar combate</button>`);
    }
    return out.join('');
  },

  _entryHtml(s, e, i, me) {
    const turns = s.phase === PHASES.TURNS;
    const now = turns ? s.turn === e.id : s.rollTurn === e.id;
    const done = isRolled(e);
    const status = turns
      ? (now ? 'joga agora' : '')
      : done ? (e.by === 'mestre' ? 'mestre rolou' : e.by === 'auto' && e.type === 'player' ? 'automático' : '')
        : now ? 'rolando…' : 'na fila';
    const roll = done
      ? `<span class="combat-total" title="${e.roll} ${formatMod(e.mod)}">${e.total}</span>`
      : `<span class="combat-total pending">?</span>`;
    const remove = this.isMaster ? `<button class="combat-remove" data-act="remove" data-id="${escapeHtml(e.id)}" aria-label="Tirar ${escapeHtml(e.name)} do combate" title="Tirar do combate">✕</button>` : '';
    const cls = ['combat-entry', e.type, now ? 'now' : '', e.id === me ? 'me' : '', done ? '' : 'waiting'].filter(Boolean).join(' ');
    return `
      <li class="${cls}"${now ? ' aria-current="true"' : ''}>
        <span class="combat-pos">${done || turns ? i + 1 : '·'}</span>
        <span class="combat-name">${escapeHtml(e.name)}${e.id === me ? ' <small>(você)</small>' : ''}${e.type === 'npc' ? ' <small>NPC</small>' : ''}</span>
        ${status ? `<span class="combat-status">${status}</span>` : ''}
        ${roll}${remove}
      </li>`;
  },

  _onClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled) return;
    const id = btn.dataset.id;
    switch (btn.dataset.act) {
      case 'roll': return this.rollMine();
      case 'roll-for': return this.rollFor(id);
      case 'act-as': return window.MasterSystem?.actAs(id);
      case 'begin': return this.begin();
      case 'end-turn': return this.endTurn();
      case 'add': return this.addMissing();
      case 'remove': return this.remove(id);
      case 'end':
        if (confirm('Encerrar o combate?')) this.end();
    }
  }
};
