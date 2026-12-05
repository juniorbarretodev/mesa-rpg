import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionOptions, suggestActions, completeText, describeOption, rollerLabel } from '../js/action-suggest.js';

const maga = {
  name: 'Lia', class: 'Maga', level: 3,
  attributes: { for: 8, des: 14, con: 12, int: 16, sab: 10, car: 10 },
  attacks: [{ id: 'a1', name: 'Cajado', dice: '1d6', bonus: 1 }],
  spells: [
    { id: 's1', name: 'Bola de Fogo', dice: '8d6', manaCost: 3 },
    { id: 's2', name: 'Raio de Gelo', dice: '1d8', manaCost: 0 },
    { id: 's3', name: 'Escudo Arcano', dice: '', manaCost: 1 }
  ]
};
const opts = actionOptions(maga);

test('a ficha vira opções com o dano e a mana salvos', () => {
  const bola = opts.find(o => o.name === 'Bola de Fogo');
  assert.deepEqual({ kind: bola.kind, notation: bola.notation, manaCost: bola.manaCost }, { kind: 'spell', notation: '8d6', manaCost: 3 });
  assert.equal(opts.find(o => o.name === 'Cajado').notation, '1d6+1');
  assert.equal(opts.find(o => o.name === 'Teste de Inteligência').notation, '1d20+3');
  assert.equal(opts.find(o => o.name === 'Teste de Força').notation, '1d20-1');
  assert.equal(actionOptions(maga, { kinds: ['spell'] }).length, 3);
  assert.deepEqual(actionOptions(null), []);
});

test('"bola" sugere Bola de Fogo, mesmo no meio da frase', () => {
  assert.equal(suggestActions('bola', opts).matches[0].name, 'Bola de Fogo');
  const r = suggestActions('lanço bola', opts);
  assert.equal(r.matches[0].name, 'Bola de Fogo');
  assert.equal(r.fragment, 'bola');
  assert.equal(suggestActions('LANÇO BÓLA', opts).matches[0].name, 'Bola de Fogo');
});

test('iniciais de cada palavra e acentos', () => {
  assert.equal(suggestActions('rai gel', opts).matches[0].name, 'Raio de Gelo');
  assert.equal(suggestActions('intelig', opts).matches[0].name, 'Teste de Inteligência');
  assert.equal(suggestActions('forca', opts).matches[0].name, 'Teste de Força');
});

test('conversa comum não vira sugestão', () => {
  assert.deepEqual(suggestActions('oi', opts).matches, []);
  assert.deepEqual(suggestActions('vamos descansar', opts).matches, []);
  assert.deepEqual(suggestActions('', opts).matches, []);
  assert.deepEqual(suggestActions('a', opts).matches, []);
});

test('completar troca só o pedaço digitado', () => {
  assert.equal(completeText('lanço bola', 'bola', 'Bola de Fogo'), 'lanço Bola de Fogo ');
  assert.equal(completeText('bola', 'bola', 'Bola de Fogo'), 'Bola de Fogo ');
  assert.equal(completeText('', '', 'Cajado'), 'Cajado ');
});

test('detalhe e quem rola', () => {
  assert.equal(describeOption(opts.find(o => o.name === 'Bola de Fogo')), '8d6 · 3 de mana');
  assert.equal(describeOption(opts.find(o => o.name === 'Escudo Arcano')), '1 de mana · sem dado');
  // Cajado sem acerto escrito: proficiência 2 + DES 14 (+2)
  assert.equal(describeOption(opts.find(o => o.name === 'Cajado')), '+4 acerto · 1d6+1');
  const comTeste = actionOptions({ ...maga, spells: [{ id: 's9', name: 'Onda Trovejante', dice: '2d8', manaCost: 1, resolve: 'save', save: 'con' }] }, { kinds: ['spell'] });
  // CD = 8 + 2 + INT 16 (+3)
  assert.equal(describeOption(comTeste[0]), 'CD 13 CON (½) · 2d8 · 1 de mana');
  assert.equal(rollerLabel(maga, 'junior'), 'Lia · Maga nv 3');
  assert.equal(rollerLabel(null, 'junior'), 'junior');
});
