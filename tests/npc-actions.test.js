import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanDice, normalizeNpcAction, normalizeNpcActions, upsertNpcAction, npcResolution, NPC_ACTION_LIMIT } from '../js/npc-actions.js';
import { absorbDamage, gainTempHp } from '../js/targets.js';

test('ação do NPC sai limpa e com padrões de 5e', () => {
  const a = normalizeNpcAction({ name: '  Mordida ', dice: '2d4 + 2', damageType: 'perfurante', toHit: '5' });
  assert.equal(a.name, 'Mordida');
  assert.equal(a.dice, '2d4+2');
  assert.equal(a.resolve, 'attack', 'sem nada: jogada de ataque');
  assert.equal(a.toHit, 5);
  assert.equal(normalizeNpcAction({ dice: 'bola' }).dice, '1d6', 'notação inválida volta ao padrão');
  assert.equal(normalizeNpcAction({ damageType: 'inventado' }).damageType, '');
  assert.equal(cleanDice('d20'), 'd20');
  assert.equal(cleanDice('x'), '');
});

test('guardar ação: mesmo nome atualiza, lista tem limite', () => {
  let list = upsertNpcAction([], { name: 'Espada', dice: '1d6' });
  const id = list[0].id;
  list = upsertNpcAction(list, { name: 'espada', dice: '1d8+1' });
  assert.equal(list.length, 1);
  assert.equal(list[0].dice, '1d8+1');
  assert.equal(list[0].id, id, 'mantém o id');
  for (let i = 0; i < 20; i++) list = upsertNpcAction(list, { name: `Golpe ${i}` });
  assert.equal(list.length, NPC_ACTION_LIMIT);
  assert.equal(normalizeNpcActions('lixo').length, 0);
});

test('resolução da ação do NPC no formato das regras', () => {
  assert.deepEqual(npcResolution({ resolve: 'attack', toHit: 4, damageType: 'cortante' }), { kind: 'attack', bonus: 4, damageType: 'cortante' });
  assert.deepEqual(npcResolution({ resolve: 'save', save: 'con', dc: 12, onSave: 'none' }),
    { kind: 'save', dc: 12, save: 'con', onSave: 'none', damageType: '' });
  assert.equal(npcResolution({ resolve: 'auto' }).kind, 'auto');
});

test('escudo (vida temporária) absorve antes da vida e não soma', () => {
  assert.deepEqual(absorbDamage(5, 8), { tempHp: 0, amount: 3, absorbed: 5 });
  assert.deepEqual(absorbDamage(10, 4), { tempHp: 6, amount: 0, absorbed: 4 });
  assert.deepEqual(absorbDamage(undefined, 7), { tempHp: 0, amount: 7, absorbed: 0 });
  assert.equal(gainTempHp(6, 4), 6, 'fica o maior');
  assert.equal(gainTempHp(2, 9), 9);
});
