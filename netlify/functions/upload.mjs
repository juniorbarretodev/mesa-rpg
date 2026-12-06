// Função da Netlify para o envio de imagens, servida em /api/upload
// (o mesmo endereço que o site já usa). A lógica fica em
// server/upload-core.js; aqui só entra e sai o pedido.
//
// Variáveis no painel da Netlify (Site configuration → Environment variables):
//   IMGBB_API_KEY            chave do ImgBB (escopo Functions)
//   VITE_FIREBASE_API_KEY    já usada no build; deixe com escopo Functions também

import { handleUpload, UPLOAD_ENV_KEYS } from '../../server/upload-core.js';

// Netlify.env é o jeito oficial nas funções; process.env fica de reserva
function readEnv() {
  const get = (key) => globalThis.Netlify?.env?.get?.(key) ?? process.env[key];
  return Object.fromEntries(UPLOAD_ENV_KEYS.map(key => [key, get(key)]));
}

export function createNetlifyUpload({ fetchFn = globalThis.fetch, env = null } = {}) {
  return async (req) => {
    const out = await handleUpload({
      method: req.method,
      authorization: req.headers.get('authorization'),
      body: req.method === 'POST' ? await req.text() : null,
      env: env || readEnv(),
      fetchFn
    });
    return new Response(JSON.stringify(out.body), {
      status: out.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...out.headers }
    });
  };
}

export default createNetlifyUpload();

export const config = { path: '/api/upload' };
