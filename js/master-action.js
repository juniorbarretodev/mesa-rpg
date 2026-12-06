// Menu do mestre para uma peça: primeiro o alvo (toque no mapa ou "Agir" na
// vez do NPC), depois o que fazer com ele: dano, cura, escudo, status ou editar.
// Os NPCs são peças do mestre: ele escolhe quem age e usa as ações salvas no card.
//
//   openMasterAction({ target, actors, actorId, onAct, onStatus, onEdit, onSaveAction })

import { escapeHtml } from './utils.js';
import { DAMAGE_TYPES, SAVE_ABILITIES, RESOLVE, RESOLVE_LABEL, describeResolution } from './rules5e.js';
import { normalizeNpcAction, npcResolution, cleanDice } from './npc-actions.js';
import { woundState } from './targets.js';

const KIND = { enemy: 'Inimigo', npc: 'Neutro', friendly: 'Aliado', player: 'Herói', object: 'Objeto' };
const TABS = [
  ['damage', '⚔️ Dano'], ['heal', '💚 Cura'], ['shield', '🛡️ Escudo'], ['status', '✨ Status'], ['edit', '✏️ Editar']
];

const options = (pairs, selected) => pairs.map(([v, l]) => `<option value="${escapeHtml(v)}" ${String(selected) === v ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('');

export function openMasterAction({ target, actors = [], actorId = '', canStatus = true, onAct, onStatus, onEdit, onSaveAction }) {
  return new Promise((resolve) => {
    const back = document.activeElement;
    let tab = 'damage';
    let actor = actors.find(a => a.id === actorId) || null;

    const overlay = document.createElement('div');
    overlay.className = 'target-overlay';
    const box = document.createElement('form');
    box.className = 'target-box master-action';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'maTitle');
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const info = [KIND[target.type] || '', target.hpMax ? `${target.hp ?? 0}/${target.hpMax} · ${woundState(target.hp, target.hpMax)}` : '', target.tempHp ? `escudo ${target.tempHp}` : '']
      .filter(Boolean).join(' · ');

    const damageHtml = (a) => {
      const act = normalizeNpcAction(a || {});
      const saved = actor?.actions || [];
      return `
        ${saved.length ? `<div class="ma-saved" aria-label="Ações salvas de ${escapeHtml(actor.name)}">
          ${saved.map(s => `<button type="button" class="ma-chip" data-saved="${escapeHtml(s.id)}" title="${escapeHtml(describeResolution(npcResolution(s)))}">${escapeHtml(s.name)} <small>${escapeHtml(s.dice)}</small></button>`).join('')}
        </div>` : ''}
        <div class="ma-grid">
          <label class="ma-wide">Nome <input class="input" name="name" maxlength="40" value="${escapeHtml(a ? act.name : '')}" placeholder="Garra, Sopro de Fogo..."></label>
          <label>Dados <input class="input" name="dice" maxlength="20" value="${escapeHtml(act.dice)}" placeholder="1d6+2" required></label>
          <label>Tipo <select class="input" name="damageType">${options([['', '—'], ...Object.entries(DAMAGE_TYPES)], act.damageType)}</select></label>
          <label class="ma-wide">Como acerta <select class="input" name="resolve">${options(Object.entries(RESOLVE_LABEL), act.resolve)}</select></label>
          <label data-for="attack">Acerto <input class="input" type="number" name="toHit" min="-10" max="30" value="${act.toHit}"></label>
          <label data-for="attack">Rolagem <select class="input" name="mode">${options([['normal', 'Normal'], ['adv', 'Vantagem'], ['dis', 'Desvantagem']], 'normal')}</select></label>
          <label data-for="save">Teste de <select class="input" name="save">${options(Object.entries(SAVE_ABILITIES), act.save)}</select></label>
          <label data-for="save">CD <input class="input" type="number" name="dc" min="1" max="40" value="${act.dc}"></label>
          <label data-for="save" class="ma-wide">Se passar <select class="input" name="onSave">${options([['half', 'Leva metade'], ['none', 'Não leva nada']], act.onSave)}</select></label>
        </div>
        ${actor ? `<label class="ma-check"><input type="checkbox" name="keep" ${a ? '' : 'checked'}> Guardar esta ação em ${escapeHtml(actor.name)}</label>` : ''}
        <button type="submit" class="btn btn-danger ma-go">Rolar ${target.type === 'player' ? 'contra' : 'em'} ${escapeHtml(target.name)}</button>`;
    };

    const simpleHtml = (kind) => `
      <div class="ma-grid">
        <label class="ma-wide">Nome <input class="input" name="name" maxlength="40" placeholder="${kind === 'heal' ? 'Poção, Curar Ferimentos...' : 'Escudo da Fé, Bênção...'}"></label>
        <label>Dados <input class="input" name="dice" maxlength="20" value="${kind === 'heal' ? '1d8+2' : '2d4+2'}" required></label>
      </div>
      <p class="target-note">${kind === 'heal'
        ? 'Soma na vida, até o máximo.'
        : 'Vida temporária: absorve o dano antes da vida. Não soma com outro escudo; fica o maior.'}</p>
      <button type="submit" class="btn ${kind === 'heal' ? 'btn-success' : 'btn-primary'} ma-go">${kind === 'heal' ? 'Curar' : 'Dar escudo a'} ${escapeHtml(target.name)}</button>`;

    const render = (prefill = null) => {
      box.innerHTML = `
        <h3 id="maTitle" class="target-title">${escapeHtml(target.name)}</h3>
        <p class="target-note">${escapeHtml(info)}</p>
        <label class="ma-actor">Quem age
          <select class="input" name="actor">${options([['', 'Mestre (sem NPC)'], ...actors.map(a => [a.id, a.name])], actor?.id || '')}</select>
        </label>
        <div class="ma-tabs" role="tablist">
          ${TABS.filter(([k]) => k !== 'status' || canStatus).map(([k, l]) => `<button type="button" role="tab" class="ma-tab${k === tab ? ' active' : ''}" aria-selected="${k === tab}" data-tab="${k}">${l}</button>`).join('')}
        </div>
        <div class="ma-body">${tab === 'damage' ? damageHtml(prefill) : simpleHtml(tab)}</div>
        <p class="ma-error" role="alert"></p>
        <div class="target-foot"><button type="button" class="btn btn-secondary btn-sm" data-cancel>Fechar</button></div>`;
      syncResolve();
    };

    const syncResolve = () => {
      const r = box.querySelector('[name="resolve"]')?.value;
      box.querySelectorAll('[data-for]').forEach(el => { el.hidden = el.dataset.for !== r; });
    };

    const done = (value) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey, true);
      back?.focus?.();
      resolve(value);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); done(undefined); } };
    document.addEventListener('keydown', onKey, true);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-cancel]')) return done(undefined);
      const t = e.target.closest('[data-tab]')?.dataset.tab;
      if (t === 'status') { done('status'); onStatus?.(); return; }
      if (t === 'edit') { done('edit'); onEdit?.(); return; }
      if (t) { tab = t; render(); return; }
      const saved = e.target.closest('[data-saved]')?.dataset.saved;
      if (saved) render(actor.actions.find(a => a.id === saved));
    });
    box.addEventListener('change', (e) => {
      if (e.target.name === 'actor') {
        actor = actors.find(a => a.id === e.target.value) || null;
        render();
      }
      if (e.target.name === 'resolve') syncResolve();
    });
    box.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(box));
      const dice = cleanDice(f.dice);
      if (!dice) {
        box.querySelector('.ma-error').textContent = 'Dados inválidos. Exemplos: 1d6+2, 2d8, 8d6.';
        return;
      }
      const go = box.querySelector('.ma-go');
      go.disabled = true;
      const actorName = actor?.name || 'Mestre';
      try {
        if (tab === 'damage') {
          const act = normalizeNpcAction({ ...f, dice, name: f.name || 'Ataque' });
          if (actor && f.keep) await onSaveAction?.(actor.id, act);
          done('acted');
          await onAct?.({ actorName, target, kind: 'damage', name: act.name, dice, res: npcResolution(act), mode: f.mode || 'normal' });
        } else {
          done('acted');
          await onAct?.({ actorName, target, kind: tab, name: f.name, dice, res: { kind: RESOLVE.AUTO } });
        }
      } catch (err) {
        console.error(err);
      }
    });

    render();
    box.querySelector('select, input')?.focus();
  });
}
