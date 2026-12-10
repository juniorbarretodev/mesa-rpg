import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NPC_SHEET_IDS, npcSheetFor } from '../js/npc-sheets.js';
import { DAMAGE_TYPES } from '../js/rules5e.js';
import { cleanDice } from '../js/npc-actions.js';

test('toda ficha é válida para o card do NPC', () => {
  for (const id of NPC_SHEET_IDS) {
    const s = npcSheetFor(id);
    assert.ok(s.hpMax >= 1 && s.hpMax <= 9999, `${id} PV`);
    assert.ok(s.ac >= 0 && s.ac <= 40, `${id} CA`);
    assert.ok(s.actions.length >= 1, `${id} sem ação`);
    for (const a of s.actions) {
      assert.ok(cleanDice(a.dice), `${id}: dado inválido em ${a.name}`);
      assert.ok(!a.damageType || DAMAGE_TYPES[a.damageType], `${id}: tipo de dano ${a.damageType}`);
    }
    for (const t of [...s.resist, ...s.immune, ...s.vuln]) assert.ok(DAMAGE_TYPES[t], `${id}: defesa ${t}`);
    assert.match(s.notes, /Base: /, `${id} sem a fonte`);
    assert.ok(['srd', 'adaptado', 'folclore'].includes(s.source));
  }
});

test('números conhecidos do SRD', () => {
  assert.equal(npcSheetFor('ogro').hpMax, 59);
  assert.equal(npcSheetFor('dragao-vermelho').ac, 22);
  assert.deepEqual(npcSheetFor('dragao-vermelho').immune, ['fogo']);
  assert.deepEqual(npcSheetFor('ente').vuln, ['fogo']);
});

test('o folclore está marcado como criação da mesa', () => {
  for (const id of ['saci', 'mapinguari', 'boitata', 'iara']) {
    assert.equal(npcSheetFor(id).source, 'folclore');
    assert.match(npcSheetFor(id).notes, /folclore brasileiro/);
  }
});
