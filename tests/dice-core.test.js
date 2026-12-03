// Testes do núcleo dos dados: rode com `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseExpression, formatNotation, rollExpression, describeRoll, parseRollCommand } from '../js/dice-core.js';

// rng que produz exatamente o valor pedido para o dado de N lados
const seq = (sidesAndValues) => {
  let i = 0;
  return () => {
    const [sides, v] = sidesAndValues[i++];
    return (v - 1 + 0.5) / sides;
  };
};

test('lê notações comuns', () => {
  assert.deepEqual(parseExpression('d20'), { dice: [{ count: 1, sides: 20, sign: 1 }], modifier: 0 });
  assert.deepEqual(parseExpression('2d6 + 3'), { dice: [{ count: 2, sides: 6, sign: 1 }], modifier: 3 });
  assert.deepEqual(parseExpression('1d20+1d4-1'), {
    dice: [{ count: 1, sides: 20, sign: 1 }, { count: 1, sides: 4, sign: 1 }], modifier: -1
  });
  assert.equal(formatNotation(parseExpression('d20+1d4+3')), '1d20+1d4+3');
  assert.equal(formatNotation(parseExpression('5')), '5');
});

test('recusa notação inválida ou exagerada com mensagem clara', () => {
  assert.throws(() => parseExpression(''), /Notação inválida/);
  assert.throws(() => parseExpression('2d'), /Notação inválida/);
  assert.throws(() => parseExpression('abc'), /Notação inválida/);
  assert.throws(() => parseExpression('999d6'), /1 a 50 dados/);
  assert.throws(() => parseExpression('1d1'), /2 a 1000 lados/);
});

test('soma dados e modificador', () => {
  const r = rollExpression('2d6+3', { rng: seq([[6, 4], [6, 5]]) });
  assert.deepEqual(r.groups[0].rolls, [4, 5]);
  assert.equal(r.total, 12);
  assert.equal(r.natural, null);
  assert.equal(r.isCritical, false);
});

test('dado negativo subtrai', () => {
  const r = rollExpression('1d8-1d4', { rng: seq([[8, 6], [4, 4]]) });
  assert.equal(r.total, 2);
});

test('20 natural é crítico e 1 natural é falha, mesmo com bônus', () => {
  assert.equal(rollExpression('d20+5', { rng: seq([[20, 20]]) }).isCritical, true);
  const fail = rollExpression('d20+5', { rng: seq([[20, 1]]) });
  assert.equal(fail.isFumble, true);
  assert.equal(fail.total, 6);
});

test('vantagem fica com o maior d20, desvantagem com o menor', () => {
  const adv = rollExpression('d20+2', { mode: 'adv', rng: seq([[20, 7], [20, 15]]) });
  assert.deepEqual(adv.groups[0].rolls, [15]);
  assert.deepEqual(adv.groups[0].dropped, [7]);
  assert.equal(adv.total, 17);
  assert.equal(adv.mode, 'adv');

  const dis = rollExpression('d20+2', { mode: 'dis', rng: seq([[20, 7], [20, 15]]) });
  assert.equal(dis.total, 9);
});

test('vantagem sem d20 é ignorada', () => {
  const r = rollExpression('2d6', { mode: 'adv', rng: seq([[6, 1], [6, 2]]) });
  assert.equal(r.mode, 'normal');
  assert.equal(r.total, 3);
});

test('descrição mostra cada dado, o descartado e o crítico', () => {
  const r = rollExpression('d20+3', { mode: 'adv', rng: seq([[20, 20], [20, 4]]) });
  assert.equal(describeRoll(r), '1d20 [20 | 4] + 3 = 23 (vantagem) CRÍTICO!');
  const s = rollExpression('2d6-1', { rng: seq([[6, 3], [6, 2]]) });
  assert.equal(describeRoll(s), '2d6 [3, 2] - 1 = 4');
});

test('comando /r do chat', () => {
  assert.deepEqual(parseRollCommand('/r 2d6+3'), { expr: '2d6+3', mode: 'normal', context: '' });
  assert.deepEqual(parseRollCommand('/r d20+5 vant Furtividade'), { expr: 'd20+5', mode: 'adv', context: 'Furtividade' });
  assert.deepEqual(parseRollCommand('/rolar d20 desvantagem'), { expr: 'd20', mode: 'dis', context: '' });
  assert.equal(parseRollCommand('oi pessoal'), null);
});
