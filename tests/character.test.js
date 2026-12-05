// Testes do modelo de personagem: rode com `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  modifier, formatMod, normalizeCharacter, blankCharacter, toFile, fromFile,
  fileName, toRoomSheet, fromRoomSheet, describeChanges, rollNotation
} from '../js/character.js';

test('modificador segue a regra (valor − 10) ÷ 2 para baixo', () => {
  assert.equal(modifier(10), 0);
  assert.equal(modifier(11), 0);
  assert.equal(modifier(14), 2);
  assert.equal(modifier(9), -1);
  assert.equal(modifier(1), -5);
  assert.equal(modifier(30), 10);
  assert.equal(formatMod(2), '+2');
  assert.equal(formatMod(-1), '-1');
});

test('ficha antiga (sem atributos) ganha valores padrão', () => {
  const c = normalizeCharacter({ name: 'Lia', class: 'Mago', hp: 14, hpMax: 18, resources: { mana: 8 } });
  assert.deepEqual(c.attributes, { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 });
  assert.equal(c.hp, 14);
  assert.equal(c.resources.manaMax, 8);
  assert.equal(c.ac, 10);
});

test('valores absurdos ficam dentro dos limites', () => {
  const c = normalizeCharacter({
    level: 99, hpMax: 5000, hp: 9999, ac: -3,
    attributes: { for: 999, des: -4, int: 'abc' },
    attacks: [{ name: 'Espada', dice: 'rm -rf', bonus: 500 }],
    items: [{ name: 'Poção', quantity: 1000 }]
  });
  assert.equal(c.level, 20);
  assert.equal(c.hpMax, 999);
  assert.equal(c.hp, 999);
  assert.equal(c.ac, 0);
  assert.equal(c.attributes.for, 30);
  assert.equal(c.attributes.des, 1);
  assert.equal(c.attributes.int, 10);
  assert.equal(c.attacks[0].dice, '1d4');
  assert.equal(c.attacks[0].bonus, 30);
  assert.equal(c.items[0].quantity, 99);
});

test('foto só aceita https ou caminho do próprio site', () => {
  assert.equal(normalizeCharacter({ avatarUrl: 'javascript:alert(1)' }).avatarUrl, '');
  assert.equal(normalizeCharacter({ avatarUrl: 'http://x.com/a.png' }).avatarUrl, '');
  assert.equal(normalizeCharacter({ avatarUrl: '//evil.com/a.png' }).avatarUrl, '');
  assert.equal(normalizeCharacter({ avatarUrl: 'https://i.ibb.co/a.png' }).avatarUrl, 'https://i.ibb.co/a.png');
  assert.equal(normalizeCharacter({ avatarUrl: '/img/tokens/heroes/mago.png' }).avatarUrl, '/img/tokens/heroes/mago.png');
});

test('exportar e importar devolve o mesmo personagem, com id novo', () => {
  const c = normalizeCharacter({ name: 'Thorin', class: 'Guerreiro', attributes: { for: 16 } });
  const back = fromFile(toFile(c));
  assert.notEqual(back.id, c.id);
  const { id: _a, ...x } = c; const { id: _b, ...y } = back;
  assert.deepEqual(y, x);
});

test('importar arquivo errado dá mensagem clara', () => {
  assert.throws(() => fromFile('não é json'), /JSON inválido/);
  assert.throws(() => fromFile('{"format":"outro"}'), /não é um personagem/);
});

test('nome do arquivo sem acento nem espaço', () => {
  assert.equal(fileName({ name: 'Lia Árvore-Dourada' }), 'lia-arvore-dourada.mesa-rpg.json');
  assert.equal(fileName({ name: '***' }), 'personagem.mesa-rpg.json');
});

test('ida e volta com a ficha da mesa guarda o progresso', () => {
  const c = blankCharacter();
  const sheet = toRoomSheet(c);
  assert.equal(sheet.characterId, c.id);
  assert.equal(sheet.reviewed, false);
  assert.deepEqual(sheet.status, []);
  const back = fromRoomSheet({ ...sheet, level: 2, hp: 5 }, c.id);
  assert.equal(back.id, c.id);
  assert.equal(back.level, 2);
  assert.equal(back.hp, 5);
  assert.equal(back.reviewed, undefined);
});

test('registro mostra o que mudou na construção, não o jogo', () => {
  const before = normalizeCharacter({
    attributes: { for: 14 }, hp: 18, hpMax: 18,
    attacks: [{ name: 'Machado', dice: '1d8', bonus: 3 }],
    items: [{ name: 'Poção', quantity: 2 }]
  });
  const played = { ...before, hp: 3, items: [{ ...before.items[0], quantity: 1 }] };
  assert.deepEqual(describeChanges(before, played), []);

  const cheated = {
    ...before, hpMax: 40,
    attributes: { ...before.attributes, for: 20 },
    attacks: [{ name: 'Machado', dice: '2d8', bonus: 9 }],
    items: [{ name: 'Poção', quantity: 9 }, { name: 'Espada Lendária', quantity: 1 }]
  };
  assert.deepEqual(describeChanges(before, cheated), [
    'Vida máx. 18 → 40',
    'FOR 14 → 20',
    'ataque Machado: 1d8+3 → 2d8+9',
    'Poção ×2 → ×9',
    'item novo: Espada Lendária ×1'
  ]);
});

test('bônus do ataque entra na rolagem', () => {
  assert.equal(rollNotation('1d6', 2), '1d6+2');
  assert.equal(rollNotation('1d6+1', 2), '1d6+3');
  assert.equal(rollNotation('d20', -1), '1d20-1');
  assert.equal(rollNotation('2d8+2', -2), '2d8');
  assert.equal(rollNotation('', 3), '');
  assert.equal(rollNotation('abc', 3), '');
});
