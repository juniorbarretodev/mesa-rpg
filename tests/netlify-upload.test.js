// Função da Netlify (netlify/functions/upload.mjs) com pedidos Request de verdade
// e fetch simulado. A lógica é a mesma do Vercel (server/upload-core.js).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import upload, { createNetlifyUpload, config } from '../netlify/functions/upload.mjs';

const ENV = { IMGBB_API_KEY: 'chave-imgbb-teste', VITE_FIREBASE_API_KEY: 'chave-firebase-teste' };
const IMAGE = Buffer.from('png de mentira').toString('base64');

function fakeFetch() {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    if (url.startsWith('https://identitytoolkit.googleapis.com/')) {
      const ok = JSON.parse(init.body).idToken === 'bom';
      return { ok, json: async () => (ok ? { users: [{ localId: 'u1' }] } : { error: {} }) };
    }
    if (url === 'https://api.imgbb.com/1/upload') {
      return { ok: true, json: async () => ({ success: true, data: { url: 'https://i.ibb.co/abc/foto.webp' } }) };
    }
    throw new Error('endereço inesperado ' + url);
  };
  fn.calls = calls;
  return fn;
}

const post = (body, token = 'bom') => new Request('https://mesa.example/api/upload', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: typeof body === 'string' ? body : JSON.stringify(body)
});

afterEach(() => { delete globalThis.Netlify; });

test('responde no mesmo endereço que o site já usa', () => {
  assert.equal(config.path, '/api/upload');
});

test('envia e devolve só o endereço, em JSON e sem cache', async () => {
  const fetchFn = fakeFetch();
  const res = await createNetlifyUpload({ fetchFn, env: ENV })(post({ image: IMAGE, name: 'Foto da Lia.png' }));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await res.json(), { url: 'https://i.ibb.co/abc/foto.webp' });
  assert.equal(fetchFn.calls[1].init.body.get('name'), 'Foto-da-Lia');
});

test('sem login: 401 e nada vai ao ImgBB', async () => {
  const fetchFn = fakeFetch();
  const res = await createNetlifyUpload({ fetchFn, env: ENV })(post({ image: IMAGE }, 'ruim'));
  assert.equal(res.status, 401);
  assert.ok(!fetchFn.calls.some(c => c.url.includes('imgbb')));
});

test('GET: 405 com Allow: POST', async () => {
  const res = await createNetlifyUpload({ fetchFn: fakeFetch(), env: ENV })(new Request('https://mesa.example/api/upload'));
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'POST');
});

test('corpo quebrado: 400', async () => {
  const res = await createNetlifyUpload({ fetchFn: fakeFetch(), env: ENV })(post('{não é json'));
  assert.equal(res.status, 400);
});

test('lê as chaves de Netlify.env na hora do pedido', async () => {
  globalThis.Netlify = { env: { get: (k) => ENV[k] } };
  const res = await createNetlifyUpload({ fetchFn: fakeFetch() })(post({ image: IMAGE }));
  assert.equal(res.status, 200);
});

test('sem chaves configuradas: 500 explicando', async () => {
  globalThis.Netlify = { env: { get: () => undefined } };
  const saved = { ...process.env };
  for (const k of Object.keys(ENV)) delete process.env[k];
  delete process.env.FIREBASE_API_KEY;
  try {
    const res = await upload(post({ image: IMAGE }));
    assert.equal(res.status, 500);
    assert.match((await res.json()).error, /não configurado/);
  } finally {
    Object.assign(process.env, saved);
  }
});
