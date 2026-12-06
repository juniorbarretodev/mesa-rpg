// Núcleo do envio de imagens, sem depender da hospedagem.
//
// Recebe a imagem do navegador, confere se quem envia está logado na Mesa
// (token do Firebase) e envia ao ImgBB com a chave guardada no servidor.
// Os adaptadores de cada hospedagem só traduzem o pedido e a resposta:
//   netlify/functions/upload.mjs  (Netlify)
//   api/upload.js                 (Vercel)
//
//   POST /api/upload
//   Authorization: Bearer <token do Firebase>
//   { "image": "<base64>", "name": "mapa.webp" }
//   → 200 { "url": "https://i.ibb.co/..." }

import { cleanBase64 } from '../js/image-fit.js';

const IMGBB_URL = 'https://api.imgbb.com/1/upload';
const LOOKUP_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';
const BASE_HEADERS = { 'Cache-Control': 'no-store' };

const reply = (status, body, headers = {}) => ({ status, body, headers: { ...BASE_HEADERS, ...headers } });
const fail = (status, error, headers) => reply(status, { error }, headers);

// Nome do arquivo sem caracteres estranhos (o ImgBB usa no endereço)
export function cleanName(name) {
  return String(name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'imagem';
}

// O token é de um usuário real deste projeto? (API REST do Firebase Auth)
async function isSignedIn(fetchFn, idToken, firebaseKey) {
  if (!idToken || idToken.length > 4096) return false;
  try {
    const r = await fetchFn(`${LOOKUP_URL}?key=${encodeURIComponent(firebaseKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    if (!r.ok) return false;
    const data = await r.json().catch(() => null);
    return Array.isArray(data?.users) && data.users.length > 0;
  } catch {
    return false;
  }
}

// body: objeto já lido ou o texto JSON do pedido.
// Devolve { status, headers, body } para o adaptador responder.
export async function handleUpload({ method, authorization, body, env = {}, fetchFn = globalThis.fetch }) {
  if (method !== 'POST') return fail(405, 'Use POST.', { Allow: 'POST' });

  const imgbbKey = env.IMGBB_API_KEY;
  const firebaseKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY;
  if (!imgbbKey || !firebaseKey) return fail(500, 'Envio de imagem não configurado no servidor.');

  const auth = String(authorization || '');
  const idToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!(await isSignedIn(fetchFn, idToken, firebaseKey))) return fail(401, 'Entre na sua conta para enviar imagens.');

  let data = body;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { data = null; }
  }
  const image = cleanBase64(data?.image);
  if (!image) return fail(400, 'Imagem inválida ou grande demais.');

  const form = new FormData();
  form.append('key', imgbbKey);
  form.append('image', image);
  form.append('name', cleanName(data?.name));

  try {
    const r = await fetchFn(IMGBB_URL, { method: 'POST', body: form });
    const out = await r.json().catch(() => null);
    const url = out?.data?.url;
    if (!r.ok || !out?.success || typeof url !== 'string' || !url.startsWith('https://')) {
      return fail(502, 'O ImgBB recusou a imagem. Tente outra.');
    }
    return reply(200, { url });
  } catch {
    return fail(502, 'Não foi possível falar com o ImgBB. Tente de novo.');
  }
}

// Variáveis que a função usa, lidas na hora do pedido
export const UPLOAD_ENV_KEYS = ['IMGBB_API_KEY', 'FIREBASE_API_KEY', 'VITE_FIREBASE_API_KEY'];
