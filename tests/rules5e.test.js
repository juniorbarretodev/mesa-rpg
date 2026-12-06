import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  proficiency, spellAbility, spellAttackBonus, spellSaveDC, weaponAttackBonus, resolutionOf,
  critNotation, resolveAttack, resolveSave, applyDefenses, damageAfterSave, describeResolution, normalizeDefenses
} from '../js/rules5e.js';

const maga = { class: 'Mago', level: 5, attributes: { for: 8, des: 14, int: 18 } };
const guerreiro = { class: 'Guerreiro', level: 3, attributes: { for: 16, des: 12 } };

test('proficiência sobe a cada 4 níveis', () => {
  assert.deepEqual([1, 4, 5, 8, 9, 13, 17, 20].map(proficiency), [2, 2, 3, 3, 4, 5, 6, 6]);
});

test('CD e acerto de magia: 8 + proficiência + atributo de conjuração', () => {
  assert.equal(spellAbility(maga), 'int');
  assert.equal(spellAttackBonus(maga), 3 + 4);
  assert.equal(spellSaveDC(maga), 8 + 3 + 4);
  assert.equal(spellAbility({ class: 'Aventureiro', attributes: { sab: 14, car: 12 } }), 'sab');
});

test('ataque com arma: bônus da ficha ou proficiência + melhor entre FOR e DES', () => {
  assert.equal(weaponAttackBonus(guerreiro, { name: 'Espada' }), 2 + 3);
  assert.equal(weaponAttackBonus(guerreiro, { name: 'Espada', toHit: 7 }), 7);
});

test('como cada habilidade chega no alvo', () => {
  assert.deepEqual(resolutionOf(guerreiro, { name: 'Espada', dice: '1d8', bonus: 3, damageType: 'cortante' }),
    { kind: 'attack', bonus: 5, damageType: 'cortante' });
  assert.deepEqual(resolutionOf(maga, { name: 'Bola de Fogo', manaCost: 3, resolve: 'save', save: 'des', damageType: 'fogo' }),
    { kind: 'save', damageType: 'fogo', dc: 15, save: 'des', onSave: 'half' });
  assert.equal(resolutionOf(maga, { name: 'Raio de Fogo', manaCost: 0, resolve: 'attack' }).bonus, 7);
  assert.equal(resolutionOf(maga, { name: 'Mísseis', manaCost: 1 }).kind, 'auto', 'magia antiga continua acertando sempre');
  assert.equal(resolutionOf(maga, { name: 'Curar', manaCost: 1, resolve: 'attack' }, { heal: true }).kind, 'auto');
});

test('crítico dobra só os dados', () => {
  assert.equal(critNotation('2d6+3'), '4d6+3');
  assert.equal(critNotation('d8'), '2d8');
  assert.equal(critNotation('1d8+1d6+2'), '2d8+2d6+2');
});

test('jogada de ataque: 20 sempre acerta, 1 sempre erra, senão compara com a CA', () => {
  assert.deepEqual(resolveAttack({ natural: 20, total: 5, ac: 30 }), { hit: true, crit: true });
  assert.deepEqual(resolveAttack({ natural: 1, total: 40, ac: 5 }), { hit: false, fumble: true });
  assert.equal(resolveAttack({ natural: 10, total: 13, ac: 13 }).hit, true, 'igual à CA acerta');
  assert.equal(resolveAttack({ natural: 10, total: 12, ac: 13 }).hit, false);
  assert.equal(resolveAttack({ natural: 9, total: 10, ac: null }).hit, true, 'sem CA cadastrada vale 10');
});

test('teste de resistência: passou leva metade ou nada', () => {
  assert.equal(resolveSave({ total: 15, dc: 15 }).success, true);
  assert.equal(damageAfterSave(27, { success: true }), 13);
  assert.equal(damageAfterSave(27, { success: true, onSave: 'none' }), 0);
  assert.equal(damageAfterSave(27, { success: false }), 27);
});

test('resistência, imunidade e vulnerabilidade pelo tipo de dano', () => {
  const esqueleto = { vuln: ['concussao'], immune: ['veneno'], resist: [] };
  assert.deepEqual(applyDefenses(9, 'concussao', esqueleto), { amount: 18, note: 'vulnerável' });
  assert.deepEqual(applyDefenses(9, 'veneno', esqueleto), { amount: 0, note: 'imune' });
  assert.deepEqual(applyDefenses(9, 'fogo', { resist: ['fogo'] }), { amount: 4, note: 'resistente' });
  assert.deepEqual(applyDefenses(9, '', esqueleto), { amount: 9, note: '' });
});

test('textos curtos e defesas limpas', () => {
  assert.equal(describeResolution({ kind: 'attack', bonus: 5 }), '+5 acerto');
  assert.equal(describeResolution({ kind: 'save', dc: 15, save: 'des', onSave: 'half' }), 'CD 15 DES (½)');
  assert.equal(describeResolution({ kind: 'auto' }), 'acerta sempre');
  assert.deepEqual(normalizeDefenses({ ac: '13', resist: ['fogo', 'inventado', 'fogo'] }),
    { ac: 13, saveMod: 0, resist: ['fogo'], immune: [], vuln: [] });
});
