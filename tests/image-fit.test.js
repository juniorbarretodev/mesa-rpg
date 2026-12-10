import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitWithin, needsShrink, base64Bytes, cleanBase64, UPLOAD_MAX_BYTES, BASE64_MAX_CHARS } from '../js/image-fit.js';

test('fitWithin mantém a proporção e não aumenta imagem pequena', () => {
  assert.deepEqual(fitWithin(4000, 2000, 1000), { width: 1000, height: 500 });
  assert.deepEqual(fitWithin(600, 1200, 512), { width: 256, height: 512 });
  assert.deepEqual(fitWithin(300, 200, 512), { width: 300, height: 200 });
  assert.deepEqual(fitWithin(5000, 3000, 0), { width: 5000, height: 3000 });
  assert.deepEqual(fitWithin(0, NaN, 100), { width: 1, height: 1 });
});

test('needsShrink: arquivo grande demais ou lado maior que o pedido', () => {
  assert.equal(needsShrink({ bytes: 1000, width: 400, height: 300, maxSide: 512 }), false);
  assert.equal(needsShrink({ bytes: 1000, width: 800, height: 300, maxSide: 512 }), true);
  assert.equal(needsShrink({ bytes: UPLOAD_MAX_BYTES + 1, width: 100, height: 100, maxSide: 0 }), true);
  assert.equal(needsShrink({ bytes: UPLOAD_MAX_BYTES, width: 9000, height: 9000, maxSide: 0 }), false);
});

test('o limite de envio cabe no pedido do Vercel depois de virar base64', () => {
  const base64 = Math.ceil(UPLOAD_MAX_BYTES / 3) * 4;
  assert.ok(base64 <= BASE64_MAX_CHARS, 'arquivo no limite precisa passar no servidor');
  assert.ok(BASE64_MAX_CHARS + 200 < 4.5 * 1024 * 1024, 'JSON precisa ficar abaixo de 4,5 MB');
});

test('base64Bytes conta o tamanho real', () => {
  const buf = Buffer.from('mesa de rpg!');
  assert.equal(base64Bytes(buf.toString('base64')), buf.length);
  assert.equal(base64Bytes(Buffer.from('ab').toString('base64')), 2);
  assert.equal(base64Bytes(''), 0);
});

test('cleanBase64 tira o prefixo e recusa o que não é base64', () => {
  const b64 = Buffer.from('imagem').toString('base64');
  assert.equal(cleanBase64(`data:image/png;base64,${b64}`), b64);
  assert.equal(cleanBase64(b64), b64);
  assert.equal(cleanBase64('não é base64!'), '');
  assert.equal(cleanBase64('abc'), '');
  assert.equal(cleanBase64(''), '');
  assert.equal(cleanBase64(null), '');
  assert.equal(cleanBase64('A'.repeat(BASE64_MAX_CHARS + 4)), '');
});
