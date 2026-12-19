import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PIECES, PIECE_GROUPS, pieceById, pieceBySrc, isBodyArt, cardSrc, sizeForSrc, searchPieces, piecesInGroup } from '../js/pieces.js';
import { NPC_SHEET_IDS, npcSheetFor } from '../js/npc-sheets.js';

const file = (src) => new URL(`../public${src}`, import.meta.url);

test('cada peça tem as duas imagens (corpo e cartão) no public/', () => {
  for (const p of PIECES) {
    assert.ok(existsSync(file(p.src)), `falta ${p.src}`);
    assert.ok(existsSync(file(p.card)), `falta ${p.card}`);
  }
});

test('84 peças de corpo inteiro, ids únicos, todas num grupo conhecido', () => {
  assert.equal(PIECES.filter(p => p.body).length, 84);
  assert.equal(new Set(PIECES.map(p => p.id)).size, PIECES.length);
  const groups = new Set(PIECE_GROUPS.map(g => g.id));
  for (const p of PIECES) assert.ok(groups.has(p.group), `${p.id} sem grupo`);
  for (const g of PIECE_GROUPS) assert.ok(piecesInGroup(g.id).length > 0, `grupo ${g.id} vazio`);
});

test('todo personagem tem ficha pronta; objeto não tem', () => {
  for (const p of PIECES.filter(p => !p.object)) assert.ok(NPC_SHEET_IDS.includes(p.id), `${p.id} sem ficha`);
  assert.equal(npcSheetFor('barril'), null);
});

test('cartão: corpo vira rosto; outras imagens ficam como estão', () => {
  assert.equal(cardSrc('/img/pecas/corpo/saci.png'), '/img/pecas/cartao/saci.png');
  assert.equal(cardSrc('https://mesa.example/img/pecas/corpo/saci.png?v=2'), '/img/pecas/cartao/saci.png');
  assert.equal(cardSrc('https://i.ibb.co/abc/foto.png'), 'https://i.ibb.co/abc/foto.png');
  assert.equal(cardSrc(''), '');
  assert.ok(isBodyArt('/img/pecas/corpo/boto.png'));
  assert.ok(!isBodyArt('/img/tokens/enemies/orc.png'));
});

test('tamanho pela imagem: dragão ancião 4×4, ogro 2×2, desconhecido 1', () => {
  assert.equal(sizeForSrc('/img/pecas/corpo/dragao-vermelho.png'), 4);
  assert.equal(sizeForSrc('/img/pecas/corpo/ogro.png'), 2);
  assert.equal(sizeForSrc('/img/pecas/corpo/ente.png'), 3);
  assert.equal(sizeForSrc('https://i.ibb.co/x.png'), 1);
  assert.equal(pieceBySrc('/img/tokens/objects/barril.png').id, 'barril');
  assert.equal(pieceById('nada'), null);
});

test('busca sem acento e sem maiúscula', () => {
  const ids = searchPieces('DRAGAO').map(p => p.id);
  assert.ok(ids.includes('dragao-dourado') && ids.includes('dragao-jovem'));
  assert.deepEqual(searchPieces('mula').map(p => p.id), ['mula-sem-cabeca']);
  assert.equal(searchPieces('').length, PIECES.length);
});

test('só os dragões anciões e o dracolich têm animação', async () => {
  const { animSrc } = await import('../js/pieces.js');
  assert.equal(animSrc('/img/pecas/corpo/dragao-vermelho.png'), '/img/pecas/anim/dragao-vermelho.webp');
  assert.equal(animSrc('https://mesa.example/img/pecas/corpo/dracolich.png?v=2'), '/img/pecas/anim/dracolich.webp');
  assert.equal(animSrc('/img/pecas/corpo/dragao-jovem.png'), '');
  assert.equal(animSrc('/img/pecas/corpo/ogro.png'), '');
  assert.equal(animSrc('/img/pecas/cartao/dragao-azul.png'), '');
  assert.equal(animSrc(''), '');
  for (const id of ['dragao-vermelho', 'dragao-dourado', 'dragao-negro', 'dragao-azul', 'dragao-prateado', 'dracolich']) {
    assert.ok(existsSync(`public${animSrc(`/img/pecas/corpo/${id}.png`)}`), id);
  }
});
