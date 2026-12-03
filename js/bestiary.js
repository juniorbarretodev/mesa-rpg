// Modelo de NPC do bestiário (users/{uid}/bestiary/{id}): só o que vale
// reaproveitar entre mesas, com limites. Funções puras: tests/book.test.js.
import { safeImageUrl } from './utils.js';

export const ALIGN_LABEL = { hostile: 'Hostil', neutral: 'Neutro', friendly: 'Amigável' };

const int = (v, min, max, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

// Modelo do bestiário a partir de um NPC em cena (só o que vale reaproveitar)
export function modelFromNpc(npc) {
  return {
    name: String(npc.name || 'NPC').slice(0, 40),
    alignment: ALIGN_LABEL[npc.alignment] ? npc.alignment : 'hostile',
    hpMax: int(npc.hpMax, 1, 9999, 10),
    initMod: int(npc.initMod, -10, 20, 0),
    ac: npc.ac == null || npc.ac === '' ? null : int(npc.ac, 0, 40, null),
    imageUrl: safeImageUrl(npc.imageUrl) ? String(npc.imageUrl).trim().slice(0, 500) : null,
    notes: String(npc.notes || '').slice(0, 500)
  };
}

