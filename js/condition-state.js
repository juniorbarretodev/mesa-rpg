// Condições aplicadas a um personagem, NPC ou peça, com duração em rodadas.
// Funções puras: tests/condition-state.test.js.
//
//   { name: 'Envenenado', rounds: 3 }    -> some sozinha depois de 3 rodadas
//   { name: 'Caído', rounds: null }      -> fica até o mestre tirar
//   { name: 'Exaustão', level: 2 }       -> níveis de 1 a 6 (regra do SRD)
//
// A ficha guarda a lista em `conditions` e, para o que já existia, os nomes em
// `status`. O NPC guarda `conditions` e `status` (texto). A peça espelha os dois.

import { CONDITIONS, findCondition } from './conditions.js';

export const MAX_CONDITIONS = 12;
export const MAX_ROUNDS = 100;
export const DURATIONS = [null, 1, 2, 3, 5, 10];

// Efeitos do kit que não são condições oficiais, mas o portal já usava
export const EXTRA_EFFECTS = [
  { id: 'sangrando', name: 'Sangrando', icon: 'sangramento' },
  { id: 'queimando', name: 'Queimando', icon: 'queimando' },
  { id: 'abencoado', name: 'Abençoado', icon: 'abencoado' },
  { id: 'protegido', name: 'Protegido', icon: 'escudo' }
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Nome oficial (pt) para os nomes antigos ("Paralizado" -> "Paralisado")
export function canonicalName(name) {
  const extra = EXTRA_EFFECTS.find(e => norm(e.name) === norm(name) || e.id === norm(name));
  if (extra) return extra.name;
  if (norm(name) === 'bendito') return 'Abençoado';
  return findCondition(name)?.name || String(name || '').trim().slice(0, 24);
}

const toEntry = (raw) => {
  const obj = typeof raw === 'string' ? { name: raw } : (raw || {});
  const name = canonicalName(obj.name);
  if (!name || name === '—') return null;
  const rounds = parseInt(obj.rounds, 10);
  const entry = { name, rounds: Number.isFinite(rounds) && rounds > 0 ? Math.min(rounds, MAX_ROUNDS) : null };
  if (findCondition(name)?.levels) {
    const level = parseInt(obj.level, 10);
    entry.level = Math.max(1, Math.min(6, Number.isFinite(level) ? level : 1));
  }
  return entry;
};

// Aceita lista de objetos, lista de nomes (status antigo) ou um nome só (NPC antigo)
export function normalizeConditions(raw) {
  const list = Array.isArray(raw) ? raw : (typeof raw === 'string' ? raw.split(',') : []);
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const entry = toEntry(item);
    if (!entry || seen.has(norm(entry.name))) continue;
    seen.add(norm(entry.name));
    out.push(entry);
    if (out.length >= MAX_CONDITIONS) break;
  }
  return out;
}

// As condições de uma ficha, NPC ou peça (usa `status` quando ainda não há `conditions`)
export function conditionsOf(entity) {
  if (!entity) return [];
  const list = normalizeConditions(entity.conditions);
  return list.length ? list : normalizeConditions(entity.status === '—' ? [] : entity.status);
}

export function setCondition(list, name, { rounds = null, level } = {}) {
  const current = normalizeConditions(list);
  const entry = toEntry({ name, rounds, level });
  if (!entry) return current;
  const i = current.findIndex(c => norm(c.name) === norm(entry.name));
  if (i >= 0) current[i] = entry;
  else if (current.length < MAX_CONDITIONS) current.push(entry);
  return current;
}

export function removeCondition(list, name) {
  return normalizeConditions(list).filter(c => norm(c.name) !== norm(canonicalName(name)));
}

// Passa uma rodada: desconta 1 de cada duração e tira as que acabaram
export function tickConditions(list) {
  const kept = [];
  const expired = [];
  for (const c of normalizeConditions(list)) {
    if (c.rounds == null) { kept.push(c); continue; }
    if (c.rounds <= 1) expired.push(c.name);
    else kept.push({ ...c, rounds: c.rounds - 1 });
  }
  return { list: kept, expired, changed: expired.length > 0 || kept.some(c => c.rounds != null) };
}

// Nomes para o campo antigo `status` ("Exaustão 2")
export function statusNames(list) {
  return normalizeConditions(list).map(c => (c.level ? `${c.name} ${c.level}` : c.name));
}

// Ícone do kit, sigla e texto de ajuda para desenhar a condição
export function conditionBadge(c) {
  const official = findCondition(c.name);
  const extra = EXTRA_EFFECTS.find(e => e.name === c.name);
  const icon = official?.icon || extra?.icon || null;
  const label = c.level ? `${c.name} ${c.level}` : c.name;
  return {
    label,
    icon: icon ? `/img/ui/status/${icon}.png` : null,
    abbr: c.name.slice(0, 2).toUpperCase(),
    rounds: c.rounds,
    title: `${label}${c.rounds ? ` · ${c.rounds} ${c.rounds === 1 ? 'rodada' : 'rodadas'}` : ''}${official ? ` — ${official.rules[0]}` : ''}`
  };
}

export const CONDITION_CHOICES = [...CONDITIONS.map(c => ({ name: c.name, levels: c.levels || 0, official: true })),
  ...EXTRA_EFFECTS.map(e => ({ name: e.name, levels: 0, official: false }))];
