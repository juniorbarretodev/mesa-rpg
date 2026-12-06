// Função api/upload.js (Vercel) com fetch, pedido e resposta simulados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createUploadHandler, cleanName } from '../api/upload.js';

const ENV = { IMGBB_API_KEY: 'chave-imgbb-teste', VITE_FIREBASE_API_KEY: 'chave-firebase-teste' };
const IMAGE = Buffer.from('png de mentira').toString('base64');

function fakeRes() {
  const res = { statusCode: 0, headers: {}, body: null };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
}

// fetch simulado: token "bom" é válido; o ImgBB responde com `imgbb`
function fakeFetch({ imgbb = { success: true, data: { url: 'https://i.ibb.co/abc/mapa.webp' } }, imgbbOk = true, imgbbThrows = false } = {}) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    if (url.startsWith('https://identitytoolkit.googleapis.com/')) {
      const { idToken } = JSON.parse(init.body);
      if (idToken === 'bom') return { ok: true, json: async () => ({ users: [{ localId: 'u1' }] }) };
      return { ok: false, json: async () => ({ error: { message: 'INVALID_ID_TOKEN' } }) };
    }
    if (url === 'https://api.imgbb.com/1/upload') {
      if (imgbbThrows) throw new Error('rede');
      return { ok: imgbbOk, json: async () => imgbb };
    }
    throw new Error('endereço inesperado ' + url);
  };
  fn.calls = calls;
  return fn;
}

const post = (body, token = 'bom') => ({
  method: 'POST',
  headers: token ? { authorization: `Bearer ${token}` } : {},
  body
});

test('envia ao ImgBB e devolve só o endereço', async () => {
  const fetchFn = fakeFetch();
  const res = fakeRes();
  await createUploadHandler({ fetchFn, env: ENV })(post({ image: IMAGE, name: 'Mapa da Caverna.png' }), res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { url: 'https://i.ibb.co/abc/mapa.webp' });
  assert.equal(res.headers['cache-control'], 'no-store');

  const [lookup, upload] = fetchFn.calls;
  assert.match(lookup.url, /accounts:lookup\?key=chave-firebase-teste$/);
  const form = upload.init.body;
  assert.equal(form.get('key'), 'chave-imgbb-teste');
  assert.equal(form.get('image'), IMAGE);
  assert.equal(form.get('name'), 'Mapa-da-Caverna');
});

test('aceita o corpo em texto e o prefixo data:', async () => {
  const res = fakeRes();
  await createUploadHandler({ fetchFn: fakeFetch(), env: ENV })(post(JSON.stringify({ image: `data:image/png;base64,${IMAGE}` })), res);
  assert.equal(res.statusCode, 200);
});

test('a chave do ImgBB nunca volta na resposta', async () => {
  const res = fakeRes();
  await createUploadHandler({ fetchFn: fakeFetch({ imgbb: { success: false, error: { message: 'chave-imgbb-teste inválida' } } }), env: ENV })(post({ image: IMAGE }), res);
  assert.equal(res.statusCode, 502);
  assert.ok(!JSON.stringify(res.body).includes('chave-imgbb-teste'));
});

test('só aceita POST', async () => {
  const res = fakeRes();
  await createUploadHandler({ fetchFn: fakeFetch(), env: ENV })({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'POST');
});

test('sem login ou com token inválido: 401 e nada vai ao ImgBB', async () => {
  for (const token of ['', 'ruim']) {
    const fetchFn = fakeFetch();
    const res = fakeRes();
    await createUploadHandler({ fetchFn, env: ENV })(post({ image: IMAGE }, token), res);
    assert.equal(res.statusCode, 401);
    assert.ok(!fetchFn.calls.some(c => c.url.includes('imgbb')));
  }
});

test('imagem ausente ou inválida: 400', async () => {
  for (const body of [{}, { image: 'isso não é base64' }, 'json quebrado{', null]) {
    const res = fakeRes();
    await createUploadHandler({ fetchFn: fakeFetch(), env: ENV })(post(body), res);
    assert.equal(res.statusCode, 400);
  }
});

test('sem as chaves no servidor: 500 explicando', async () => {
  const res = fakeRes();
  await createUploadHandler({ fetchFn: fakeFetch(), env: { VITE_FIREBASE_API_KEY: 'x' } })(post({ image: IMAGE }), res);
  assert.equal(res.statusCode, 500);
  assert.match(res.body.error, /não configurado/);
});

test('ImgBB fora do ar ou devolvendo endereço estranho: 502', async () => {
  for (const opts of [{ imgbbThrows: true }, { imgbbOk: false }, { imgbb: { success: true, data: { url: 'javascript:alert(1)' } } }]) {
    const res = fakeRes();
    await createUploadHandler({ fetchFn: fakeFetch(opts), env: ENV })(post({ image: IMAGE }), res);
    assert.equal(res.statusCode, 502);
  }
});

test('cleanName deixa só letras, números, - e _', () => {
  assert.equal(cleanName('Mapa da Caverna.png'), 'Mapa-da-Caverna');
  assert.equal(cleanName('../../etc/passwd'), 'etc-passwd');
  assert.equal(cleanName(''), 'imagem');
  assert.equal(cleanName('x'.repeat(100)).length, 60);
});
