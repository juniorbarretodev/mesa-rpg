// Geometria do tabuleiro: grade de 20×20 casas sobre o mapa quadrado.
//
// O tabuleiro tem tamanho lógico fixo de 800×600 (js/map-fit.js). O mapa
// quadrado aparece no meio, com 600×600, então sobram 100px de cada lado
// (uma "bancada" para peças fora do mapa). Cada casa tem 30px e vale 1,5 m
// (5 pés, como no D&D 5e). As posições das peças continuam em pixels, para
// as mesas antigas não quebrarem. Funções puras: tests/board-grid.test.js.

export const BOARD_W = 800;
export const BOARD_H = 600;
export const GRID_COLS = 20;
export const CELL = BOARD_H / GRID_COLS;          // 30px
export const GRID_X = (BOARD_W - BOARD_H) / 2;    // 100px: o mapa começa aqui
export const GRID_Y = 0;
export const METERS_PER_CELL = 1.5;
export const MAX_SIZE = 4;

// Casas de lado que a peça ocupa (1 a 4)
export function pieceSize(token) {
  const n = parseInt(token?.size, 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_SIZE, n)) : 1;
}

export const footprint = (size) => pieceSize({ size }) * CELL;

// Encaixa o canto superior esquerdo da peça na casa mais próxima,
// sem sair do tabuleiro.
export function snapToGrid(x, y, size = 1) {
  const side = footprint(size);
  const col = Math.round((Number(x) - GRID_X) / CELL);
  const row = Math.round((Number(y) - GRID_Y) / CELL);
  const minCol = Math.ceil(-GRID_X / CELL);
  const maxCol = Math.floor((BOARD_W - side - GRID_X) / CELL);
  const maxRow = Math.floor((BOARD_H - side - GRID_Y) / CELL);
  const c = Math.max(minCol, Math.min(maxCol, Number.isFinite(col) ? col : 0));
  const r = Math.max(0, Math.min(maxRow, Number.isFinite(row) ? row : 0));
  return { x: GRID_X + c * CELL, y: GRID_Y + r * CELL };
}

// Canto da peça para que o centro dela fique no ponto (onde o mestre soltou)
export function cornerForCenter(px, py, size = 1) {
  const half = footprint(size) / 2;
  return snapToGrid(px - half, py - half, size);
}

// Distância em metros entre duas peças, contando casas como no 5e
// (cada casa na diagonal também conta 1,5 m)
export function distanceMeters(a, b) {
  const ca = { x: (a.x - GRID_X) / CELL, y: (a.y - GRID_Y) / CELL };
  const cb = { x: (b.x - GRID_X) / CELL, y: (b.y - GRID_Y) / CELL };
  const cells = Math.max(Math.abs(Math.round(ca.x - cb.x)), Math.abs(Math.round(ca.y - cb.y)));
  return cells * METERS_PER_CELL;
}

// Camada de desenho: peça mais embaixo na tela fica na frente
export function depthFor(token) {
  const bottom = (Number(token?.y) || 0) + footprint(pieceSize(token));
  return 10 + Math.round(bottom / CELL);
}
