import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PHASES, createCombat, recordRoll, canRoll, beginTurns, advanceTurn, canEndTurn,
  removeEntry, addEntry, displayOrder, sortByInitiative
} from '../js/combat-core.js';

// rng que devolve os valores de d20 pedidos, em sequência
const dice = (...rolls) => { let i = 0; return () => (rolls[i++ % rolls.length] - 1) / 20; };

const players = [
  { id: 'u-bruno', name: 'Bruno', mod: 1 },
  { id: 'u-ana', name: 'Ana', mod: 2 },
  { id: 'u-caio', name: 'Caio', mod: 0 }
];
const npcs = [{ id: 'tok-esq', name: 'Esqueleto', mod: 2 }, { id: 'tok-orc', name: 'Orc', mod: 1 }];

// Batalha pronta: ordem ana 21, esqueleto 12, bruno 12, orc 6, caio 1
function battle() {
  let s = createCombat({ players, npcs, rng: dice(10, 5) });
  s = recordRoll(s, 'u-ana', 19);
  s = recordRoll(s, 'u-bruno', 11);
  return beginTurns(s, { rng: dice(1) });
}

test('a chamada rola os NPCs e põe os jogadores numa fila alfabética', () => {
  const s = createCombat({ players, npcs, rng: dice(10, 5) });
  assert.equal(s.phase, PHASES.INITIATIVE);
  assert.deepEqual(s.rollQueue, ['u-ana', 'u-bruno', 'u-caio']);
  assert.equal(s.rollTurn, 'u-ana');
  assert.equal(s.entries['tok-esq'].total, 12);
  assert.equal(s.entries['tok-orc'].total, 6);
  assert.equal(s.entries['u-ana'].total, undefined);
});

test('um de cada vez: fora da vez não rola, e a vez passa sozinha', () => {
  let s = createCombat({ players, npcs, rng: dice(10) });
  assert.equal(canRoll(s, 'u-bruno'), false);
  assert.equal(recordRoll(s, 'u-bruno', 15), null);
  s = recordRoll(s, 'u-ana', 15);
  assert.equal(s.entries['u-ana'].total, 17);
  assert.equal(s.rollTurn, 'u-bruno');
  assert.equal(recordRoll(s, 'u-ana', 20), null, 'não rola duas vezes');
  s = recordRoll(s, 'u-bruno', 3);
  s = recordRoll(s, 'u-caio', 8);
  assert.equal(s.rollTurn, null);
});

test('o mestre rola por quem não está e o resto da fila segue', () => {
  let s = createCombat({ players, npcs, rng: dice(10) });
  s = recordRoll(s, 'u-caio', 12, { isMaster: true, by: 'mestre' });
  assert.equal(s.entries['u-caio'].by, 'mestre');
  assert.equal(s.rollTurn, 'u-ana');
  s = recordRoll(s, 'u-ana', 2);
  assert.equal(s.rollTurn, 'u-bruno');
  s = recordRoll(s, 'u-bruno', 2);
  assert.equal(s.rollTurn, null, 'Caio já tinha rolado');
});

test('rolagem inválida é recusada', () => {
  const s = createCombat({ players, npcs });
  assert.equal(recordRoll(s, 'u-ana', 0), null);
  assert.equal(recordRoll(s, 'u-ana', 21), null);
  assert.equal(recordRoll(s, 'ninguem', 5, { isMaster: true }), null);
});

test('encerrar a chamada ordena, rola quem faltou e começa a rodada 1', () => {
  let s = createCombat({ players, npcs, rng: dice(10, 5) });
  s = recordRoll(s, 'u-ana', 19);            // 21
  s = recordRoll(s, 'u-bruno', 11);          // 12 (empata com o Esqueleto: mod 2 > 1)
  const t = beginTurns(s, { rng: dice(1) }); // Caio: 1 + 0 = 1
  assert.equal(t.phase, PHASES.TURNS);
  assert.equal(t.round, 1);
  assert.equal(t.entries['u-caio'].by, 'auto');
  assert.deepEqual(t.order, ['u-ana', 'tok-esq', 'u-bruno', 'tok-orc', 'u-caio']);
  assert.equal(t.turn, 'u-ana');
  assert.equal(beginTurns(t), null, 'só sai da chamada uma vez');
});

test('fim do turno segue a ordem e a volta ao topo abre nova rodada', () => {
  let s = beginTurns(createCombat({ players: players.slice(0, 1), npcs: npcs.slice(0, 1), rng: dice(10) }), { rng: dice(20) });
  assert.deepEqual(s.order, ['u-bruno', 'tok-esq']);
  assert.equal(canEndTurn(s, 'u-bruno'), true);
  assert.equal(canEndTurn(s, 'tok-esq'), false);
  assert.equal(canEndTurn(s, 'qualquer', { isMaster: true }), true);
  s = advanceTurn(s);
  assert.deepEqual([s.turn, s.round], ['tok-esq', 1]);
  assert.equal(canEndTurn(s, 'u-bruno'), false, 'jogador não passa a vez do NPC');
  s = advanceTurn(s);
  assert.deepEqual([s.turn, s.round], ['u-bruno', 2]);
  assert.equal(advanceTurn(s, { expectedTurn: 'tok-esq' }), null, 'clique repetido não pula ninguém');
});

test('NPC derrotado sai da ordem sem bagunçar a vez', () => {
  let s = battle();
  s = advanceTurn(s); // vez do esqueleto
  s = removeEntry(s, 'tok-esq');
  assert.equal(s.turn, 'u-bruno');
  assert.equal(s.order.includes('tok-esq'), false);
  s = removeEntry(s, 'u-ana');
  assert.equal(s.turn, 'u-bruno');
  s = advanceTurn(advanceTurn(s)); // orc, caio
  assert.equal(s.turn, 'u-caio');
  s = removeEntry(s, 'u-caio');
  assert.deepEqual([s.turn, s.round], ['u-bruno', 2], 'era o último: volta ao topo numa rodada nova');
});

test('quem sai durante a chamada não trava a fila', () => {
  let s = createCombat({ players, npcs });
  s = removeEntry(s, 'u-ana');
  assert.equal(s.rollTurn, 'u-bruno');
});

test('NPC novo no meio da batalha entra no lugar certo', () => {
  let s = battle();
  s = addEntry(s, { id: 'tok-lobo', name: 'Lobo', mod: 0, type: 'enemy' }, { rng: dice(8) });
  assert.equal(s.entries['tok-lobo'].total, 8);
  assert.deepEqual(s.order, ['u-ana', 'tok-esq', 'u-bruno', 'tok-lobo', 'tok-orc', 'u-caio']);
  assert.equal(s.turn, 'u-ana');
});

test('jogador que chega durante a chamada entra no fim da fila', () => {
  let s = createCombat({ players: players.slice(0, 1), npcs });
  s = recordRoll(s, 'u-bruno', 10);
  assert.equal(s.rollTurn, null);
  s = addEntry(s, { id: 'u-dani', name: 'Dani', type: 'player', mod: 3 });
  assert.equal(s.rollTurn, 'u-dani');
});

test('lista da tela: quem rolou primeiro, depois quem falta na ordem da fila', () => {
  let s = createCombat({ players, npcs, rng: dice(10, 5) });
  s = recordRoll(s, 'u-ana', 2); // 4
  assert.deepEqual(displayOrder(s).map(e => e.id), ['tok-esq', 'tok-orc', 'u-ana', 'u-bruno', 'u-caio']);
  assert.deepEqual(sortByInitiative([]), []);
  assert.deepEqual(displayOrder(null), []);
});
