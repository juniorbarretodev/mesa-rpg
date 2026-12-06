// Sugestões da ficha enquanto o jogador digita: "bola" -> Bola de Fogo (8d6, 3 de mana).
// Funções puras: recebem a ficha da mesa e o texto digitado, devolvem as opções.

import { ATTRIBUTES, modifier, rollNotation } from './character.js';
import { resolutionOf, describeResolution } from './rules5e.js';
import { isHealing } from './targets.js';

export const normalizeText = (text) => String(text || '')
  .toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .trim();

// Tudo o que a ficha sabe rolar. kinds: 'attack', 'spell', 'attr'
export function actionOptions(sheet, { kinds = ['attack', 'spell', 'attr'] } = {}) {
  if (!sheet) return [];
  const out = [];
  if (kinds.includes('attack')) {
    for (const a of sheet.attacks || []) {
      out.push({ kind: 'attack', id: a.id, name: a.name, notation: rollNotation(a.dice, a.bonus), manaCost: 0, hit: describeResolution(resolutionOf(sheet, a)) });
    }
  }
  if (kinds.includes('spell')) {
    for (const s of sheet.spells || []) {
      // "acerta sempre" não precisa aparecer: só jogada de ataque e teste de resistência
      const r = resolutionOf(sheet, s, { heal: isHealing(s) });
      const hit = s.dice && r.kind !== 'auto' ? describeResolution(r) : '';
      out.push({ kind: 'spell', id: s.id, name: s.name, notation: s.dice ? rollNotation(s.dice, 0) : '', manaCost: Number(s.manaCost) || 0, hit });
    }
  }
  if (kinds.includes('attr')) {
    const attrs = sheet.attributes || {};
    for (const { key, name } of ATTRIBUTES) {
      out.push({ kind: 'attr', id: key, name: `Teste de ${name}`, notation: rollNotation('1d20', modifier(attrs[key])), manaCost: 0, aliases: [name] });
    }
  }
  return out;
}

// Quão bem o texto bate com o nome: 3 começa igual, 2 cada palavra digitada
// começa uma palavra do nome, 1 aparece no meio, 0 não bate.
function score(query, option) {
  const names = [option.name, ...(option.aliases || [])].map(normalizeText);
  let best = 0;
  for (const name of names) {
    if (name.startsWith(query)) return 3;
    const words = name.split(/\s+/);
    const typed = query.split(/\s+/);
    if (typed.every(t => words.some(w => w.startsWith(t)))) best = Math.max(best, 2);
    else if (query.length >= 3 && name.includes(query)) best = Math.max(best, 1);
  }
  return best;
}

// O jogador escreve frases ("lanço bola"): tenta o fim da frase, das 3 últimas
// palavras até a última, e fica com o trecho mais longo que achar algo.
// Devolve { matches, fragment } para quem quiser completar o texto.
export function suggestActions(text, options, { limit = 5 } = {}) {
  const words = normalizeText(text).split(/\s+/).filter(Boolean);
  const rawWords = String(text || '').trim().split(/\s+/).filter(Boolean);
  for (let n = Math.min(3, words.length); n >= 1; n--) {
    const query = words.slice(-n).join(' ');
    if (query.length < 2) continue;
    const ranked = options
      .map(option => ({ option, s: score(query, option) }))
      .filter(r => r.s > 0)
      .sort((a, b) => b.s - a.s || a.option.name.localeCompare(b.option.name, 'pt-BR'));
    if (ranked.length) {
      return { matches: ranked.slice(0, limit).map(r => r.option), fragment: rawWords.slice(-n).join(' ') };
    }
  }
  return { matches: [], fragment: '' };
}

// Troca o pedaço digitado pelo nome completo: "lanço bola" -> "lanço Bola de Fogo "
export function completeText(text, fragment, name) {
  const trimmed = String(text || '').replace(/\s+$/, '');
  if (!fragment || !trimmed.endsWith(fragment)) return `${trimmed ? `${trimmed} ` : ''}${name} `;
  return `${trimmed.slice(0, trimmed.length - fragment.length)}${name} `;
}

// Linha de detalhe mostrada na sugestão
export function describeOption(option) {
  const parts = [];
  if (option.hit) parts.push(option.hit);
  if (option.notation) parts.push(option.notation);
  if (option.manaCost) parts.push(`${option.manaCost} de mana`);
  if (option.kind === 'spell' && !option.notation) parts.push('sem dado');
  return parts.join(' · ');
}

// "Lia · Maga nv 3" para mostrar quem está rolando
export function rollerLabel(sheet, nick = '') {
  if (!sheet?.name) return nick || '';
  const klass = sheet.class ? ` · ${sheet.class}` : '';
  const level = sheet.level ? ` nv ${sheet.level}` : '';
  return `${sheet.name}${klass}${level}`;
}
