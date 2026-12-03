// Interface das condições: selos (cards, ficha, peça) e a janela do mestre
// para pôr e tirar condições com duração em rodadas.
import { findCondition } from './conditions.js';
import {
  CONDITION_CHOICES, DURATIONS, conditionBadge, conditionsOf, normalizeConditions,
  removeCondition, setCondition
} from './condition-state.js';
import { SoundManager } from './sounds.js';
import { escapeHtml } from './utils.js';

// Selos com ícone do kit (ou sigla) e rodadas restantes
export function conditionBadgesHtml(entityOrList) {
  const list = Array.isArray(entityOrList) ? normalizeConditions(entityOrList) : conditionsOf(entityOrList);
  return list.map(c => {
    const b = conditionBadge(c);
    return `<span class="status-badge cond-badge" title="${escapeHtml(b.title)}">`
      + (b.icon ? `<img src="${b.icon}" alt="">` : '')
      + `${escapeHtml(b.label)}${b.rounds ? `<small class="cond-rounds">${b.rounds}r</small>` : ''}</span>`;
  }).join('');
}

// Selos pequenos em volta da peça (até 4 + "+n")
export function tokenConditionsHtml(token) {
  const list = conditionsOf(token);
  if (!list.length) return '';
  const shown = list.slice(0, 4).map(c => {
    const b = conditionBadge(c);
    return `<span class="token-cond" title="${escapeHtml(b.title)}">`
      + (b.icon ? `<img src="${b.icon}" alt="">` : `<b>${escapeHtml(b.abbr)}</b>`)
      + (b.rounds ? `<i>${b.rounds}</i>` : '') + '</span>';
  }).join('');
  const more = list.length > 4 ? `<span class="token-cond token-cond-more" title="${escapeHtml(list.slice(4).map(c => c.name).join(', '))}"><b>+${list.length - 4}</b></span>` : '';
  return `<div class="token-conds" aria-label="Condições: ${escapeHtml(list.map(c => c.name).join(', '))}">${shown}${more}</div>`;
}

const durationLabel = (d) => (d == null ? 'Até tirar' : `${d} ${d === 1 ? 'rodada' : 'rodadas'}`);

// Janela do mestre. onChange(lista) é chamado a cada mudança (salva na hora).
export function openConditionsModal({ title, entity, inBattle = false, onChange }) {
  document.querySelectorAll('.cond-modal').forEach(el => el.querySelector('[data-close]')?.click());
  let list = conditionsOf(entity);

  const modal = document.createElement('div');
  modal.className = 'modal-overlay-npc cond-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', `Condições: ${title}`);

  const render = () => {
    const active = new Map(list.map(c => [c.name, c]));
    modal.innerHTML = `
      <div class="npc-modal-box cond-box">
        <div class="cond-head">
          <h3>Condições: ${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" data-close aria-label="Fechar">✕</button>
        </div>
        <p class="text-muted cond-hint">${inBattle
          ? 'A duração conta as rodadas da batalha: a condição some sozinha quando acaba.'
          : 'Fora da batalha as rodadas não passam: a duração começa a contar quando a batalha começar.'}</p>
        <ul class="cond-list">
          ${CONDITION_CHOICES.map(choice => {
            const on = active.get(choice.name);
            const rule = findCondition(choice.name)?.rules[0] || 'Efeito do portal (não é condição oficial).';
            const icon = conditionBadge({ name: choice.name }).icon;
            return `<li class="cond-row${on ? ' on' : ''}">
              <button type="button" class="cond-toggle" data-toggle="${escapeHtml(choice.name)}" aria-pressed="${!!on}">
                ${icon ? `<img src="${icon}" alt="">` : '<span class="cond-dot" aria-hidden="true"></span>'}
                <span><b>${escapeHtml(choice.name)}</b><small>${escapeHtml(rule)}</small></span>
              </button>
              ${on ? `<div class="cond-opts">
                ${choice.levels ? `<label>Nível <select class="input" data-level="${escapeHtml(choice.name)}">
                  ${Array.from({ length: choice.levels }, (_, i) => i + 1).map(l => `<option value="${l}"${on.level === l ? ' selected' : ''}>${l}</option>`).join('')}
                </select></label>` : ''}
                <label>Duração <select class="input" data-rounds="${escapeHtml(choice.name)}">
                  ${DURATIONS.map(d => `<option value="${d ?? ''}"${(on.rounds ?? null) === d ? ' selected' : ''}>${durationLabel(d)}</option>`).join('')}
                  ${on.rounds && !DURATIONS.includes(on.rounds) ? `<option value="${on.rounds}" selected>${durationLabel(on.rounds)}</option>` : ''}
                </select></label>
              </div>` : ''}
            </li>`;
          }).join('')}
        </ul>
        <div class="cond-foot">
          ${list.length ? '<button type="button" class="btn btn-sm btn-secondary" data-clear>Tirar todas</button>' : ''}
          <button type="button" class="btn btn-sm btn-primary" data-close>Pronto</button>
        </div>
      </div>`;
  };

  // Redesenha e devolve o foco ao mesmo controle (teclado e leitor de tela não se perdem)
  const commit = (next, focusSelector) => {
    list = next;
    onChange?.(list);
    render();
    if (focusSelector) modal.querySelector(focusSelector)?.focus();
  };

  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const close = () => {
    document.removeEventListener('keydown', onKey);
    modal.remove();
    SoundManager.playModalClose();
  };
  document.addEventListener('keydown', onKey);

  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('[data-close]')) return close();
    if (e.target.closest('[data-clear]')) return commit([], '[data-close]');
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const name = toggle.dataset.toggle;
      const on = list.some(c => c.name === name);
      if (!on) SoundManager.playStatus(name);
      commit(on ? removeCondition(list, name) : setCondition(list, name), `[data-toggle="${CSS.escape(name)}"]`);
    }
  });
  modal.addEventListener('change', (e) => {
    const rounds = e.target.closest('[data-rounds]');
    const level = e.target.closest('[data-level]');
    if (rounds) {
      const cur = list.find(c => c.name === rounds.dataset.rounds);
      commit(setCondition(list, rounds.dataset.rounds, { rounds: rounds.value || null, level: cur?.level }),
        `[data-rounds="${CSS.escape(rounds.dataset.rounds)}"]`);
    }
    if (level) {
      const cur = list.find(c => c.name === level.dataset.level);
      commit(setCondition(list, level.dataset.level, { rounds: cur?.rounds, level: level.value }),
        `[data-level="${CSS.escape(level.dataset.level)}"]`);
    }
  });

  render();
  document.body.appendChild(modal);
  modal.querySelector('.cond-toggle')?.focus();
  SoundManager.playModalOpen();
  return modal;
}
