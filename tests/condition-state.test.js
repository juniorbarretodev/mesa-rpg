// Testes das condições com duração (`npm test`)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeConditions, conditionsOf, setCondition, removeCondition,
  tickConditions, statusNames, conditionBadge, MAX_CONDITIONS
} from '../js/condition-state.js';

test('aceita o formato antigo e corrige nomes', () => {
  assert.deepEqual(normalizeConditions(['Paralizado', 'Assustado', 'Bendito', 'Sangrando']), [
    { name: 'Paralisado', rounds: null }, { name: 'Amedrontado', rounds: null },
    { name: 'Abençoado', rounds: null }, { name: 'Sangrando', rounds: null }
  ]);
  assert.deepEqual(conditionsOf({ status: '—' }), []);
  assert.deepEqual(conditionsOf({ status: 'Caído' }), [{ name: 'Caído', rounds: null }]);
  assert.deepEqual(conditionsOf({ conditions: [], status: ['Envenenado'] }), [{ name: 'Envenenado', rounds: null }]);
});

test('não repete condição e respeita o limite', () => {
  assert.equal(normalizeConditions(['Caído', 'caido', { name: 'Prone' }]).length, 1);
  const many = Array.from({ length: 30 }, (_, i) => `Efeito ${i}`);
  assert.equal(normalizeConditions(many).length, MAX_CONDITIONS);
});

test('pôr de novo troca a duração; tirar remove', () => {
  let list = setCondition([], 'Envenenado', { rounds: 3 });
  list = setCondition(list, 'Envenenado', { rounds: 1 });
  assert.deepEqual(list, [{ name: 'Envenenado', rounds: 1 }]);
  list = setCondition(list, 'Caído');
  assert.deepEqual(removeCondition(list, 'envenenado'), [{ name: 'Caído', rounds: null }]);
});

test('exaustão tem nível de 1 a 6', () => {
  const [ex] = setCondition([], 'Exaustão', { level: 9 });
  assert.equal(ex.level, 6);
  assert.deepEqual(statusNames([ex, { name: 'Caído' }]), ['Exaustão 6', 'Caído']);
});

test('cada rodada desconta 1 e a condição some sozinha ao acabar', () => {
  const start = [{ name: 'Envenenado', rounds: 2 }, { name: 'Atordoado', rounds: 1 }, { name: 'Caído', rounds: null }];
  const r1 = tickConditions(start);
  assert.deepEqual(r1.expired, ['Atordoado']);
  assert.deepEqual(r1.list, [{ name: 'Envenenado', rounds: 1 }, { name: 'Caído', rounds: null }]);
  const r2 = tickConditions(r1.list);
  assert.deepEqual(r2.expired, ['Envenenado']);
  assert.deepEqual(r2.list, [{ name: 'Caído', rounds: null }]);
  assert.equal(tickConditions(r2.list).changed, false);
});

test('selo da peça: ícone do kit quando existe, sigla quando não', () => {
  const poison = conditionBadge({ name: 'Envenenado', rounds: 2 });
  assert.equal(poison.icon, '/img/ui/status/veneno.png');
  assert.match(poison.title, /2 rodadas/);
  const prone = conditionBadge({ name: 'Caído', rounds: null });
  assert.equal(prone.icon, null);
  assert.equal(prone.abbr, 'CA');
});
