// Janela "Defesas" do NPC: classe de armadura, bônus nos testes de resistência
// e como ele reage a cada tipo de dano (normal, resistente, imune, vulnerável).
//   openDefensesModal({ title, defenses }) -> Promise: defesas novas | undefined (cancelou)

import { escapeHtml } from './utils.js';
import { DAMAGE_TYPES, normalizeDefenses } from './rules5e.js';

const LEVELS = [['', 'normal'], ['resist', 'resiste (½)'], ['immune', 'imune'], ['vuln', 'vulnerável (×2)']];

export function openDefensesModal({ title = 'Defesas', defenses = {} } = {}) {
  const d = normalizeDefenses(defenses);
  const levelOf = (type) => (d.immune.includes(type) ? 'immune' : d.resist.includes(type) ? 'resist' : d.vuln.includes(type) ? 'vuln' : '');

  return new Promise((resolve) => {
    const back = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'target-overlay';
    overlay.innerHTML = `
      <form class="target-box defenses-box" role="dialog" aria-modal="true" aria-labelledby="defTitle">
        <h3 id="defTitle" class="target-title">${escapeHtml(title)}: defesas</h3>
        <div class="defenses-nums">
          <label>CA <small>(o ataque precisa empatar ou passar)</small>
            <input class="input" type="number" name="ac" min="0" max="40" value="${d.ac ?? ''}" placeholder="10">
          </label>
          <label>Bônus nos testes <small>(somado ao d20 contra a CD da magia)</small>
            <input class="input" type="number" name="saveMod" min="-10" max="20" value="${d.saveMod}">
          </label>
        </div>
        <p class="target-note">Dano por tipo</p>
        <div class="defenses-types">
          ${Object.entries(DAMAGE_TYPES).map(([type, label]) => `
            <label class="defenses-type">
              <span>${escapeHtml(label)}</span>
              <select class="input" name="t_${type}">
                ${LEVELS.map(([v, l]) => `<option value="${v}" ${levelOf(type) === v ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </label>`).join('')}
        </div>
        <div class="target-foot">
          <button type="button" class="btn btn-secondary btn-sm" data-cancel>Cancelar</button>
          <button type="submit" class="btn btn-primary btn-sm">Salvar</button>
        </div>
      </form>`;
    document.body.appendChild(overlay);
    const form = overlay.querySelector('form');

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
      if (e.target === overlay || e.target.closest('[data-cancel]')) done(undefined);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const byLevel = { resist: [], immune: [], vuln: [] };
      Object.keys(DAMAGE_TYPES).forEach((type) => {
        const level = data.get(`t_${type}`);
        if (byLevel[level]) byLevel[level].push(type);
      });
      done(normalizeDefenses({ ac: data.get('ac'), saveMod: data.get('saveMod'), ...byLevel }));
    });
    form.querySelector('input')?.focus();
  });
}

// Resumo curto para o card: "resiste fogo · imune veneno"
export function defensesSummary(src = {}) {
  const d = normalizeDefenses(src);
  const names = (list) => list.map(t => DAMAGE_TYPES[t].toLowerCase()).join(', ');
  return [
    d.resist.length && `resiste ${names(d.resist)}`,
    d.immune.length && `imune ${names(d.immune)}`,
    d.vuln.length && `vulnerável ${names(d.vuln)}`
  ].filter(Boolean).join(' · ');
}
