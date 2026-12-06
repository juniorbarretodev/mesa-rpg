// Testes do livro do mestre: condições do SRD e modelos do bestiário (`npm test`)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, SRD_ATTRIBUTION, findCondition, searchConditions } from '../js/conditions.js';
import { modelFromNpc } from '../js/bestiary.js';

test('traz as 15 condições do SRD 5.2.1, sem repetir', () => {
  assert.equal(CONDITIONS.length, 15);
  assert.equal(new Set(CONDITIONS.map(c => c.id)).size, 15);
  assert.ok(CONDITIONS.every(c => c.name && c.en && c.rules.length));
});

test('atribuição da licença CC-BY-4.0 está completa', () => {
  assert.match(SRD_ATTRIBUTION, /System Reference Document 5\.2\.1/);
  assert.match(SRD_ATTRIBUTION, /Wizards of the Coast LLC/);
  assert.match(SRD_ATTRIBUTION, /https:\/\/www\.dndbeyond\.com\/srd/);
  assert.match(SRD_ATTRIBUTION, /creativecommons\.org\/licenses\/by\/4\.0\/legalcode/);
});

test('acha condição por nome em português, inglês ou nome antigo do portal', () => {
  assert.equal(findCondition('caído').id, 'caido');
  assert.equal(findCondition('Prone').id, 'caido');
  assert.equal(findCondition('Paralizado').id, 'paralisado');
  assert.equal(findCondition('Assustado').id, 'amedrontado');
  assert.equal(findCondition('Sangrando'), null);
});

test('busca nas regras', () => {
  const crit = searchConditions('crítico').map(c => c.id);
  assert.deepEqual(crit.sort(), ['inconsciente', 'paralisado']);
  assert.equal(searchConditions('').length, 15);
});

test('modelo do bestiário guarda só o reaproveitável e com limites', () => {
  const m = modelFromNpc({
    id: 'npc_1', name: 'Orc chefe', alignment: 'hostile', hp: 3, hpMax: '45', initMod: 99,
    ac: '13', imageUrl: 'javascript:alert(1)', notes: 'x'.repeat(900), status: 'Caído',
    resist: ['fogo', 'inventado'], saveMod: '3'
  });
  assert.deepEqual(Object.keys(m).sort(),
    ['ac', 'actions', 'alignment', 'hpMax', 'imageUrl', 'immune', 'initMod', 'name', 'notes', 'resist', 'saveMod', 'vuln']);
  assert.deepEqual(m.actions, []);
  assert.equal(modelFromNpc({ name: 'Lobo', actions: [{ name: 'Mordida', dice: '2d4+2' }] }).actions[0].dice, '2d4+2');
  assert.deepEqual(m.resist, ['fogo'], 'só tipos de dano conhecidos');
  assert.equal(m.saveMod, 3);
  assert.equal(m.hpMax, 45);
  assert.equal(m.initMod, 20);
  assert.equal(m.ac, 13);
  assert.equal(m.imageUrl, null);
  assert.equal(m.notes.length, 500);
  assert.equal(modelFromNpc({ name: 'Aldeão', alignment: '???' }).alignment, 'hostile');
  assert.equal(modelFromNpc({ name: 'Sem CA', ac: '' }).ac, null);
});
