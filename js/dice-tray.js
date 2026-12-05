// Bandeja de dados: botões, vantagem/desvantagem, rolagem secreta (mestre)
// e o registro público de rolagens. A mesma bandeja serve ao mestre e ao jogador.
//
//   DiceTray.mount(container, { isMaster, onRoll })
//   DiceTray.roll('d20+3', { context: 'Furtividade' })
//   DiceTray.mode / DiceTray.consumeMode(resultado) -> vantagem para rolagens de fora

import { DiceSystem } from './dice.js';
import { DiceLog } from './dice-log.js';
import { MODES, describeRoll } from './dice-core.js';
import { AuthSystem } from './auth.js';
import { SoundManager } from './sounds.js';
import { escapeHtml } from './utils.js';
import { attachSuggest } from './suggest-ui.js';

const QUICK = [
  ['1d4', 'd4'], ['1d6', 'd6'], ['1d8', 'd8'], ['1d10', 'd10'],
  ['1d12', 'd12'], ['1d20', 'd20'], ['2d6', '2d6'], ['1d100', 'd100']
];
const FILTER_KEY = 'mesa-rpg-dados-filtro';

const store = {
  get() { try { return localStorage.getItem(FILTER_KEY) || 'all'; } catch { return 'all'; } },
  set(v) { try { localStorage.setItem(FILTER_KEY, v); } catch { /* sem armazenamento: só não lembra */ } }
};

function trayHtml(isMaster) {
  return `
    <p class="tray-as" hidden>Rolando como <b></b></p>
    <div class="tray-display" id="trayDisplay" aria-live="polite">
      <b class="tray-total">–</b>
      <span class="tray-detail">Escolha um dado</span>
    </div>
    <div class="tray-dice" role="group" aria-label="Rolar dado">
      ${QUICK.map(([n, label]) => `
        <button type="button" class="btn btn-secondary btn-sm dice-btn" data-dice="${n}">
          <img class="dice-icon" src="/img/ui/dice/${label === '2d6' ? '2d6' : label}.png" alt="">${label}
        </button>`).join('')}
    </div>
    <div class="tray-modes" role="group" aria-label="Modo da próxima rolagem de d20">
      ${Object.entries(MODES).map(([k, label]) => `
        <button type="button" class="tray-chip" data-mode="${k}" aria-pressed="${k === 'normal'}">${label}</button>`).join('')}
      ${isMaster ? '<button type="button" class="tray-chip secret" data-secret aria-pressed="false" title="Os jogadores veem só que você rolou">Secreta</button>' : ''}
    </div>
    <form class="tray-custom" autocomplete="off">
      <input type="text" class="input" name="expr" placeholder="1d20+1d4+3" aria-label="Notação dos dados" maxlength="40">
      <span class="tray-ctx"><input type="text" class="input" name="ctx" placeholder="${isMaster ? 'Para quê? (opcional)' : 'Para quê? Ex.: Força'}" aria-label="Motivo da rolagem" maxlength="60"></span>
      <button type="submit" class="btn btn-primary btn-sm">Rolar</button>
    </form>
    <div class="tray-log-head">
      <h3 class="panel-title">Registro</h3>
      <div class="tray-filter" role="group" aria-label="Filtrar registro">
        <button type="button" class="tray-chip" data-filter="all">Todas</button>
        <button type="button" class="tray-chip" data-filter="mine">Só minhas</button>
      </div>
    </div>
    <ol class="tray-log" id="trayLog" aria-label="Rolagens da mesa"></ol>
    <p class="tray-tip text-muted">No chat: <code>/r 2d6+3</code> ou <code>/r d20+5 vant Furtividade</code></p>`;
}

function entryHtml(r, myUid) {
  const time = new Date(r.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const who = r.character ? `${r.character} (${r.rolledBy || '?'})` : (r.rolledBy || '?');
  const head = `<span class="tray-who">${escapeHtml(who)}</span>${r.context ? ` · ${escapeHtml(r.context)}` : ''}<time>${time}</time>`;
  const mine = r.rolledById === myUid ? ' mine' : '';

  // Secreta vista por um jogador: só o aviso
  if (r.secret && !r.groups) {
    return `<li class="tray-entry secret${mine}"><div class="tray-entry-head">${head}</div><div class="tray-entry-body">rolou em segredo 🎲</div></li>`;
  }
  const dice = (r.groups || []).map((g, i) => {
    const sign = g.sign < 0 ? '− ' : i ? '+ ' : '';
    const kept = g.rolls.map(v => `<span class="${g.sides === 20 && g.count === 1 && (v === 20 || v === 1) ? (v === 20 ? 'nat20' : 'nat1') : ''}">${v}</span>`).join(', ');
    const dropped = (g.dropped || []).length ? ` <s title="descartado">${g.dropped.join(', ')}</s>` : '';
    return `${sign}${g.count}d${g.sides} [${kept}${dropped}]`;
  }).join(' ');
  const mod = r.modifier ? ` ${r.modifier > 0 ? '+' : '−'} ${Math.abs(r.modifier)}` : '';
  const mode = r.mode && r.mode !== 'normal' ? `<em>${MODES[r.mode]}</em>` : '';
  const tag = r.crit ? '<strong class="tray-tag crit">CRÍTICO</strong>' : r.fumble ? '<strong class="tray-tag fumble">FALHA</strong>' : '';
  const cls = `${r.crit ? ' crit' : ''}${r.fumble ? ' fumble' : ''}${r.secret ? ' secret' : ''}${mine}`;
  const legacy = !r.groups ? `${escapeHtml(r.dice || '')} [${(r.results || []).join(', ')}]` : '';

  return `
    <li class="tray-entry${cls}">
      <div class="tray-entry-head">${head}${r.secret ? '<span class="tray-tag secret">secreta</span>' : ''}</div>
      <div class="tray-entry-body">${legacy || dice}${mod} = <b>${r.total}</b> ${mode} ${tag}</div>
    </li>`;
}

export const DiceTray = {
  el: null,
  isMaster: false,
  mode: 'normal',
  secret: false,
  filter: 'all',
  rolls: [],
  onRoll: null,

  // suggest: { find(texto), render(item), onPick(item) } liga sugestões da ficha
  // ao campo "Para quê?" (escolher já faz a ação: ataque, magia ou teste).
  mount(container, { isMaster = false, onRoll = null, suggest = null } = {}) {
    this.el = container;
    this.isMaster = isMaster;
    this.onRoll = onRoll;
    this.filter = store.get();
    container.classList.add('dice-tray');
    container.innerHTML = trayHtml(isMaster);
    this._syncChips();

    container.addEventListener('click', (e) => {
      const dice = e.target.closest('[data-dice]');
      const mode = e.target.closest('[data-mode]');
      const filter = e.target.closest('[data-filter]');
      if (dice) this.roll(dice.dataset.dice);
      else if (mode) { this.mode = mode.dataset.mode; this._syncChips(); }
      else if (e.target.closest('[data-secret]')) { this.secret = !this.secret; this._syncChips(); }
      else if (filter) { this.filter = filter.dataset.filter; store.set(this.filter); this._syncChips(); this._renderLog(); }
    });

    container.querySelector('.tray-custom').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const expr = form.expr.value.trim();
      if (!expr) return;
      this.roll(expr, { context: form.ctx.value.trim() }).then(ok => { if (ok) { form.expr.value = ''; form.ctx.value = ''; } });
    });

    if (suggest) {
      const ctx = container.querySelector('[name="ctx"]');
      attachSuggest(ctx, {
        find: suggest.find,
        render: suggest.render,
        onPick: (item) => { ctx.value = ''; suggest.onPick(item); }
      });
    }

    let seen = null; // a primeira leitura (histórico) não toca nada
    const since = Date.now() - 5000;
    DiceLog.subscribe((rolls) => {
      if (seen) {
        // Crítico ou falha de outra pessoa: a mesa toda ouve
        const me = AuthSystem.currentUser?.uid;
        const fresh = rolls.filter(r => !seen.has(r.id) && r.rolledById !== me && r.timestamp > since);
        if (fresh.some(r => r.crit)) SoundManager.play('dados/critico');
        else if (fresh.some(r => r.fumble)) SoundManager.play('dados/falha');
      }
      seen = new Set(rolls.map(r => r.id));
      this.rolls = rolls;
      this._renderLog();
    });
  },

  // Mostra acima do visor quem está rolando ("Lia · Maga nv 3")
  setWho(label) {
    const line = this.el?.querySelector('.tray-as');
    if (!line) return;
    line.hidden = !label;
    line.querySelector('b').textContent = label || '';
  },

  // Vantagem/desvantagem vale para uma rolagem de d20 só e depois volta ao normal.
  // Rolagens feitas fora da bandeja (ataques da ficha) leem o modo e avisam o uso.
  consumeMode(result) {
    if (result?.mode && result.mode !== 'normal' && this.mode !== 'normal') {
      this.mode = 'normal';
      this._syncChips();
    }
  },

  async roll(expr, { context = '', mode } = {}) {
    const display = this.el?.querySelector('#trayDisplay');
    let result;
    try {
      result = await DiceSystem.rollWithAnimation(expr, display?.querySelector('.tray-total'), {
        animate: !!display, mode: mode || this.mode
      });
    } catch (err) {
      this._show(null, err.message);
      SoundManager.playError();
      return false;
    }
    this._show(result);
    if (!mode) this.consumeMode(result);
    await DiceLog.publish(result, context, { secret: this.isMaster && this.secret });
    this.onRoll?.(result, expr);
    return result;
  },

  // Mostra no visor uma rolagem feita fora da bandeja (ex.: ação da ficha)
  show(result, error = '') { this._show(result, error); },

  _show(result, error = '') {
    const display = this.el?.querySelector('#trayDisplay');
    if (!display) return;
    display.classList.toggle('crit', !!result?.isCritical);
    display.classList.toggle('fumble', !!result?.isFumble);
    display.classList.toggle('error', !!error);
    display.querySelector('.tray-total').textContent = result ? result.total : '!';
    display.querySelector('.tray-detail').textContent = error || describeRoll(result);
  },

  _syncChips() {
    if (!this.el) return;
    this.el.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === this.mode)));
    this.el.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === this.filter)));
    const secret = this.el.querySelector('[data-secret]');
    if (secret) secret.setAttribute('aria-pressed', String(this.secret));
    this.el.classList.toggle('is-secret', this.secret);
  },

  _renderLog() {
    const log = this.el?.querySelector('#trayLog');
    if (!log) return;
    const uid = AuthSystem.currentUser?.uid;
    const rolls = this.filter === 'mine' ? this.rolls.filter(r => r.rolledById === uid) : this.rolls;
    log.innerHTML = rolls.length
      ? rolls.slice().reverse().map(r => entryHtml(r, uid)).join('')
      : `<li class="tray-empty text-muted">${this.filter === 'mine' ? 'Você ainda não rolou nada.' : 'Nenhuma rolagem ainda.'}</li>`;
  }
};
