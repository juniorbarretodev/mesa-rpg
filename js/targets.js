// Alvos de ataques e magias (funções puras): quem pode ser alvo, como achar
// "no esqueleto" no texto do chat e quanto de vida sobra depois do golpe.

export const normalizeText = (text) => String(text || '')
  .toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const HEAL_WORDS = ['cura', 'curar', 'regener', 'restaur', 'heal', 'revigor', 'vitalidade'];

// Magia de cura soma vida no alvo; o resto tira
export function isHealing(ability = {}) {
  if (ability.soundType === 'magia/cura') return true;
  const name = normalizeText(ability.name);
  return HEAL_WORDS.some(w => name.includes(w));
}

const ORDER_DAMAGE = { enemy: 0, npc: 1, friendly: 2, player: 3 };
const ORDER_HEAL = { player: 0, friendly: 1, npc: 2, enemy: 3 };

// Peças que podem ser alvo: visíveis, nada de objetos, e para dano só quem
// ainda está de pé. Inimigos primeiro no dano, heróis primeiro na cura.
export function targetCandidates(tokens, { heal = false } = {}) {
  const order = heal ? ORDER_HEAL : ORDER_DAMAGE;
  return Object.values(tokens || {})
    .filter(t => t && t.id && t.visible !== false && t.type in order)
    .filter(t => heal || !(Number(t.hpMax) > 0 && Number(t.hp) <= 0))
    .sort((a, b) => order[a.type] - order[b.type] || String(a.name).localeCompare(String(b.name), 'pt-BR', { numeric: true }));
}

const CONNECTORS = /^(?:(?:em cima d[oa]s?|contra|no|na|nos|nas|em|num|numa|pro|pra|para o|para a|pelo|pela|vs|versus|alvo:?|o|a|os|as)\s+)+/;

// "lanço bola de fogo no esqueleto 2" -> texto do alvo: "esqueleto 2"
export function targetText(message, abilityName = '') {
  const msg = normalizeText(message);
  const name = normalizeText(abilityName);
  let rest = msg;
  const at = name ? msg.indexOf(name) : -1;
  if (at >= 0) rest = msg.slice(at + name.length);
  else {
    const m = msg.match(/\b(?:contra|no|na|nos|nas|em|vs|alvo:?)\s+(.+)$/);
    rest = m ? m[0] : '';
  }
  rest = rest.trim().replace(CONNECTORS, '').replace(/[!.?]+$/, '').trim();
  return rest || '';
}

// Acha a peça pelo texto: nome igual, começa igual, contém, ou alguma
// palavra do nome começa com a primeira palavra digitada.
export function findTarget(text, candidates) {
  const q = normalizeText(text);
  if (!q || !candidates?.length) return null;
  const named = candidates.map(t => ({ t, n: normalizeText(t.name) }));
  const first = q.split(' ')[0];
  return (
    named.find(x => x.n === q) ||
    named.find(x => x.n.startsWith(q)) ||
    named.find(x => q.startsWith(x.n + ' ') || q.startsWith(x.n)) ||
    (q.length >= 3 && named.find(x => x.n.includes(q))) ||
    (first.length >= 3 && named.find(x => x.n.split(' ').some(w => w.startsWith(first)))) ||
    null
  )?.t || null;
}

// Vida depois do golpe ou da cura, sempre entre 0 e o máximo
export function hpAfter(hp, hpMax, amount, { heal = false } = {}) {
  const max = Math.max(1, Number(hpMax) || 1);
  const now = Math.max(0, Number(hp) || 0);
  const delta = Math.max(0, Math.trunc(Number(amount) || 0));
  return heal ? Math.min(max, now + delta) : Math.max(0, now - delta);
}

// Escudo = vida temporária (regra do 5e): absorve o dano antes da vida e
// não soma com outro escudo; fica o maior.
export function absorbDamage(tempHp, amount) {
  const temp = Math.max(0, Math.trunc(Number(tempHp) || 0));
  const dmg = Math.max(0, Math.trunc(Number(amount) || 0));
  const absorbed = Math.min(temp, dmg);
  return { tempHp: temp - absorbed, amount: dmg - absorbed, absorbed };
}

export function gainTempHp(current, gained) {
  return Math.max(Math.max(0, Math.trunc(Number(current) || 0)), Math.max(0, Math.trunc(Number(gained) || 0)));
}

// Como o personagem enxerga a vida de alguém (sem números)
export function woundState(hp, max) {
  if (!max) return '';
  const p = hp / max;
  return p <= 0 ? 'caído' : p >= 1 ? 'ileso' : p > 0.5 ? 'ferido' : p > 0.25 ? 'muito ferido' : 'quase caindo';
}
