// Regras de acerto do D&D 5e (SRD 5.2.1), em funções puras:
//
//   - Jogada de ataque: d20 + bônus contra a CA do alvo. 20 natural sempre
//     acerta e é crítico (os dados de dano rolam em dobro); 1 natural sempre erra.
//   - Teste de resistência: o alvo rola d20 + modificador contra a CD de quem
//     lançou (8 + proficiência + atributo de conjuração). Passou: metade do
//     dano ou nada, conforme a magia.
//   - Acerta sempre: o dano entra direto (ex.: Mísseis Mágicos, curas).
//   - Resistência a um tipo de dano: metade (para baixo). Vulnerabilidade:
//     o dobro. Imunidade: nada.

import { modifier, DAMAGE_TYPES } from './character.js';

export { DAMAGE_TYPES };

export const RESOLVE = { ATTACK: 'attack', SAVE: 'save', AUTO: 'auto' };
export const RESOLVE_LABEL = { attack: 'Jogada de ataque', save: 'Teste de resistência', auto: 'Acerta sempre' };

export const SAVE_ABILITIES = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
export const SAVE_SHORT = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };


// Atributo de conjuração por classe
const SPELL_ABILITY = {
  Mago: 'int', 'Clérigo': 'sab', Druida: 'sab', Patrulheiro: 'sab',
  Bardo: 'car', Feiticeiro: 'car', Paladino: 'car', Bruxo: 'car'
};

// Bônus de proficiência: +2 nos níveis 1–4, +3 nos 5–8 ... +6 nos 17–20
export function proficiency(level = 1) {
  const lv = Math.max(1, Math.min(20, Math.trunc(Number(level)) || 1));
  return 2 + Math.floor((lv - 1) / 4);
}

const mod = (sheet, key) => modifier(sheet?.attributes?.[key]);

export function spellAbility(sheet) {
  if (SPELL_ABILITY[sheet?.class]) return SPELL_ABILITY[sheet.class];
  // Classe sem conjuração definida: o melhor entre INT, SAB e CAR
  return ['int', 'sab', 'car'].reduce((best, k) => (mod(sheet, k) > mod(sheet, best) ? k : best), 'int');
}

export const spellAttackBonus = (sheet) => proficiency(sheet?.level) + mod(sheet, spellAbility(sheet));
export const spellSaveDC = (sheet) => 8 + proficiency(sheet?.level) + mod(sheet, spellAbility(sheet));

// Ataque com arma: o bônus escrito na ficha ou, se vazio, proficiência +
// o melhor entre Força e Destreza
export function weaponAttackBonus(sheet, attack = {}) {
  if (Number.isFinite(attack.toHit)) return attack.toHit;
  return proficiency(sheet?.level) + Math.max(mod(sheet, 'for'), mod(sheet, 'des'));
}

// Como esta habilidade chega no alvo
export function resolutionOf(sheet, ability = {}, { heal = false } = {}) {
  const damageType = DAMAGE_TYPES[ability.damageType] ? ability.damageType : '';
  if (heal) return { kind: RESOLVE.AUTO, damageType };
  const isSpell = 'manaCost' in ability || 'resolve' in ability;
  if (!isSpell) return { kind: RESOLVE.ATTACK, bonus: weaponAttackBonus(sheet, ability), damageType };
  const kind = Object.values(RESOLVE).includes(ability.resolve) ? ability.resolve : RESOLVE.AUTO;
  if (kind === RESOLVE.ATTACK) return { kind, bonus: spellAttackBonus(sheet), damageType };
  if (kind === RESOLVE.SAVE) {
    return {
      kind, damageType,
      dc: spellSaveDC(sheet),
      save: SAVE_ABILITIES[ability.save] ? ability.save : 'des',
      onSave: ability.onSave === 'none' ? 'none' : 'half'
    };
  }
  return { kind, damageType };
}

// Crítico: os dados de dano rolam em dobro, o bônus não ('2d6+3' -> '4d6+3')
export function critNotation(notation) {
  return String(notation || '').replace(/(\d*)d(\d+)/gi, (_, n, s) => `${(parseInt(n, 10) || 1) * 2}d${s}`);
}

export function resolveAttack({ natural, total, ac }) {
  if (natural === 20) return { hit: true, crit: true };
  if (natural === 1) return { hit: false, fumble: true };
  return { hit: total >= (Number.isFinite(ac) ? ac : 10) };
}

export function resolveSave({ total, dc }) {
  return { success: total >= dc };
}

// Defesas do alvo: { resist: [...], immune: [...], vuln: [...] }
export function applyDefenses(amount, damageType, defenses = {}) {
  const n = Math.max(0, Math.trunc(Number(amount) || 0));
  if (!damageType) return { amount: n, note: '' };
  if ((defenses.immune || []).includes(damageType)) return { amount: 0, note: 'imune' };
  if ((defenses.resist || []).includes(damageType)) return { amount: Math.floor(n / 2), note: 'resistente' };
  if ((defenses.vuln || []).includes(damageType)) return { amount: n * 2, note: 'vulnerável' };
  return { amount: n, note: '' };
}

// Dano que chega depois do teste de resistência e das defesas
export function damageAfterSave(amount, { success, onSave = 'half' }) {
  const n = Math.max(0, Math.trunc(Number(amount) || 0));
  if (!success) return n;
  return onSave === 'none' ? 0 : Math.floor(n / 2);
}

// Texto curto para a ficha e as sugestões: "+5 acerto", "CD 13 DES", "acerta sempre"
export function describeResolution(r) {
  if (!r) return '';
  if (r.kind === RESOLVE.ATTACK) return `${r.bonus >= 0 ? '+' : ''}${r.bonus} acerto`;
  if (r.kind === RESOLVE.SAVE) return `CD ${r.dc} ${SAVE_SHORT[r.save]}${r.onSave === 'none' ? '' : ' (½)'}`;
  return 'acerta sempre';
}

// Defesas guardadas no NPC, já limpas
export function normalizeDefenses(src = {}) {
  const list = (v) => (Array.isArray(v) ? [...new Set(v.filter(t => DAMAGE_TYPES[t]))] : []);
  const int = (v, min, max) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null;
  };
  return {
    ac: int(src.ac, 0, 40),
    saveMod: int(src.saveMod, -10, 20) ?? 0,
    resist: list(src.resist),
    immune: list(src.immune),
    vuln: list(src.vuln)
  };
}
