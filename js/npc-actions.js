// Ações salvas no card do NPC (funções puras): "Espada Curta 1d6+2, +4 acerto",
// "Sopro de Fogo 6d6, teste de DES CD 13". O mestre usa pelo menu do alvo e
// pode guardar uma ação nova na hora. Vai junto para o bestiário.

import { DAMAGE_TYPES, SAVE_ABILITIES, RESOLVE } from './rules5e.js';
import { parseExpression } from './dice-core.js';

export const NPC_ACTION_LIMIT = 12;

const int = (v, min, max, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

// Notação de dados válida e curta ("1d6+2"); inválida vira ''
export function cleanDice(text) {
  const s = String(text ?? '').replace(/\s+/g, '').toLowerCase().slice(0, 20);
  if (!s) return '';
  try {
    const p = parseExpression(s);
    return p.dice.length || p.modifier ? s : '';
  } catch {
    return '';
  }
}

export function normalizeNpcAction(src = {}) {
  const resolve = Object.values(RESOLVE).includes(src.resolve) ? src.resolve : RESOLVE.ATTACK;
  return {
    id: String(src.id || `act_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`).slice(0, 40),
    name: String(src.name || 'Ataque').trim().slice(0, 40) || 'Ataque',
    dice: cleanDice(src.dice) || '1d6',
    damageType: DAMAGE_TYPES[src.damageType] ? src.damageType : '',
    resolve,
    toHit: int(src.toHit, -10, 30, 4),
    save: SAVE_ABILITIES[src.save] ? src.save : 'des',
    dc: int(src.dc, 1, 40, 13),
    onSave: src.onSave === 'none' ? 'none' : 'half'
  };
}

export function normalizeNpcActions(list) {
  return (Array.isArray(list) ? list : []).slice(0, NPC_ACTION_LIMIT).map(normalizeNpcAction);
}

// Guarda (ou atualiza, pelo nome) uma ação na lista do NPC
export function upsertNpcAction(list, action) {
  const clean = normalizeNpcAction(action);
  const current = normalizeNpcActions(list);
  const same = current.findIndex(a => a.name.toLowerCase() === clean.name.toLowerCase());
  if (same >= 0) {
    current[same] = { ...clean, id: current[same].id };
    return current;
  }
  return [...current, clean].slice(-NPC_ACTION_LIMIT);
}

// No mesmo formato de resolutionOf() (rules5e.js)
export function npcResolution(action) {
  const a = normalizeNpcAction(action);
  if (a.resolve === RESOLVE.ATTACK) return { kind: a.resolve, bonus: a.toHit, damageType: a.damageType };
  if (a.resolve === RESOLVE.SAVE) return { kind: a.resolve, dc: a.dc, save: a.save, onSave: a.onSave, damageType: a.damageType };
  return { kind: RESOLVE.AUTO, damageType: a.damageType };
}
