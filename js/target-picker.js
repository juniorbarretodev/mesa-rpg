// Janela "Em quem?" para escolher o alvo de um ataque ou magia.
//   pickTarget({ title, candidates, note, allowSelf }) -> Promise:
//     peça escolhida | 'self' (em você) | null (sem alvo) | undefined (cancelou)

import { escapeHtml } from './utils.js';
import { woundState } from './targets.js';

const KIND = { enemy: 'Inimigo', npc: 'Neutro', friendly: 'Aliado', player: 'Herói' };

export function pickTarget({ title = 'Em quem?', candidates = [], note = '', allowSelf = false } = {}) {
  return new Promise((resolve) => {
    const back = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'target-overlay';
    overlay.innerHTML = `
      <div class="target-box" role="dialog" aria-modal="true" aria-labelledby="targetTitle">
        <h3 id="targetTitle" class="target-title">${escapeHtml(title)}</h3>
        ${note ? `<p class="target-note">${escapeHtml(note)}</p>` : ''}
        <div class="target-list">
          ${allowSelf ? `<button type="button" class="target-btn" data-i="self"><b>Em você</b><small>sua ficha</small></button>` : ''}
          ${candidates.map((t, i) => `
            <button type="button" class="target-btn ${t.type}" data-i="${i}">
              <b>${escapeHtml(t.name)}</b>
              <small>${KIND[t.type] || ''}${t.hpMax ? ` · ${woundState(t.hp, t.hpMax)}` : ''}</small>
            </button>`).join('')}
        </div>
        <div class="target-foot">
          <button type="button" class="btn btn-secondary btn-sm" data-i="none">Sem alvo</button>
          <button type="button" class="btn btn-secondary btn-sm" data-i="cancel">Cancelar</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const done = (value) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey, true);
      back?.focus?.();
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); done(undefined); }
    };
    document.addEventListener('keydown', onKey, true);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) return done(undefined);
      const btn = e.target.closest('[data-i]');
      if (!btn) return;
      const i = btn.dataset.i;
      if (i === 'cancel') done(undefined);
      else if (i === 'none') done(null);
      else if (i === 'self') done('self');
      else done(candidates[Number(i)]);
    });
    overlay.querySelector('.target-btn, [data-i="none"]')?.focus();
  });
}
