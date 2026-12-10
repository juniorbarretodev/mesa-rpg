import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELL, GRID_X, BOARD_W, BOARD_H, METERS_PER_CELL, pieceSize, footprint, snapToGrid, cornerForCenter, distanceMeters, depthFor } from '../js/board-grid.js';

test('a grade de 20 casas cobre o mapa quadrado no meio do tabuleiro', () => {
  assert.equal(CELL, 30);
  assert.equal(GRID_X, 100);
  assert.equal(GRID_X + 20 * CELL, 700);
  assert.equal(METERS_PER_CELL, 1.5);
});

test('tamanho da peça fica entre 1 e 4 casas', () => {
  assert.equal(pieceSize({}), 1);
  assert.equal(pieceSize({ size: '3' }), 3);
  assert.equal(pieceSize({ size: 9 }), 4);
  assert.equal(pieceSize({ size: 0 }), 1);
  assert.equal(footprint(4), 120);
});

test('encaixa na casa mais próxima', () => {
  assert.deepEqual(snapToGrid(114, 44), { x: 100, y: 30 });
  assert.deepEqual(snapToGrid(116, 46), { x: 130, y: 60 });
});

test('não deixa a peça sair do tabuleiro, nem a grande', () => {
  assert.deepEqual(snapToGrid(-50, -50), { x: 10, y: 0 });
  const big = snapToGrid(5000, 5000, 4);
  assert.ok(big.x + footprint(4) <= BOARD_W && big.y + footprint(4) <= BOARD_H);
  assert.equal((big.x - GRID_X) % CELL, 0);
});

test('o centro da peça cai onde o mestre soltou', () => {
  assert.deepEqual(cornerForCenter(415, 315, 1), { x: 400, y: 300 });
  assert.deepEqual(cornerForCenter(430, 330, 2), { x: 400, y: 300 });
  assert.deepEqual(cornerForCenter(460, 360, 4), { x: 400, y: 300 });
});

test('distância em metros, diagonal conta como reta (5e)', () => {
  assert.equal(distanceMeters({ x: 100, y: 0 }, { x: 190, y: 0 }), 4.5);
  assert.equal(distanceMeters({ x: 100, y: 0 }, { x: 190, y: 90 }), 4.5);
});

test('peça mais embaixo fica na frente', () => {
  assert.ok(depthFor({ y: 300 }) > depthFor({ y: 60 }));
  assert.ok(depthFor({ y: 60, size: 4 }) > depthFor({ y: 60, size: 1 }));
});
