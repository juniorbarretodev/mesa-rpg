import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHealing, targetCandidates, targetText, findTarget, hpAfter, woundState } from '../js/targets.js';

const tokens = {
  a: { id: 'a', name: 'Esqueleto 1', type: 'enemy', hp: 20, hpMax: 20 },
  b: { id: 'b', name: 'Esqueleto 2', type: 'enemy', hp: 0, hpMax: 20 },
  c: { id: 'c', name: 'Goblin Arqueiro', type: 'enemy', hp: 7, hpMax: 7 },
  d: { id: 'd', name: 'Taverneiro', type: 'npc', hp: 10, hpMax: 10 },
  e: { id: 'e', name: 'Lia', type: 'player', ownerId: 'u1', hp: 5, hpMax: 24 },
  f: { id: 'f', name: 'Baú', type: 'object' },
  g: { id: 'g', name: 'Orc Escondido', type: 'enemy', hp: 15, hpMax: 15, visible: false }
};

test('cura ou dano pelo nome da magia', () => {
  assert.equal(isHealing({ name: 'Curar Ferimentos' }), true);
  assert.equal(isHealing({ name: 'Palavra Curativa' }), true);
  assert.equal(isHealing({ name: 'Bola de Fogo' }), false);
  assert.equal(isHealing({ name: 'X', soundType: 'magia/cura' }), true);
});

test('alvos: inimigos primeiro no dano, sem objetos, caídos nem escondidos', () => {
  assert.deepEqual(targetCandidates(tokens).map(t => t.id), ['a', 'c', 'd', 'e']);
  assert.deepEqual(targetCandidates(tokens, { heal: true }).map(t => t.id), ['e', 'd', 'a', 'b', 'c']);
});

test('o texto do alvo sai do que o jogador escreveu', () => {
  assert.equal(targetText('lanço bola de fogo no esqueleto 1', 'Bola de Fogo'), 'esqueleto 1');
  assert.equal(targetText('Bola de Fogo contra o goblin!', 'Bola de Fogo'), 'goblin');
  assert.equal(targetText('ataco com a espada em cima do orc', 'espada'), 'orc');
  assert.equal(targetText('Bola de Fogo', 'Bola de Fogo'), '');
  assert.equal(targetText('ataque no taverneiro', ''), 'taverneiro');
});

test('acha a peça mesmo com o nome incompleto', () => {
  const alive = targetCandidates(tokens);
  assert.equal(findTarget('esqueleto 1', alive).id, 'a');
  assert.equal(findTarget('esqueleto', alive).id, 'a', 'o caído não conta');
  assert.equal(findTarget('goblin', alive).id, 'c');
  assert.equal(findTarget('arqueiro', alive).id, 'c');
  assert.equal(findTarget('tavern', alive).id, 'd');
  assert.equal(findTarget('dragão', alive), null);
  assert.equal(findTarget('', alive), null);
  assert.equal(findTarget('orc', alive), null, 'escondido não é alvo');
});

test('vida depois do golpe fica entre 0 e o máximo', () => {
  assert.equal(hpAfter(20, 20, 36), 0);
  assert.equal(hpAfter(20, 20, 7), 13);
  assert.equal(hpAfter(5, 24, 30, { heal: true }), 24);
  assert.equal(hpAfter(5, 24, -10), 5, 'valor negativo não cura');
});

test('estado de ferimento sem números', () => {
  assert.equal(woundState(0, 20), 'caído');
  assert.equal(woundState(20, 20), 'ileso');
  assert.equal(woundState(4, 20), 'quase caindo');
});
