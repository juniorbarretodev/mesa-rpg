// Função do Vercel: recebe a imagem do navegador e envia ao ImgBB.
//
// A chave do ImgBB fica só aqui, no servidor (variável IMGBB_API_KEY no painel
// do Vercel), e nunca chega ao navegador. Só quem está logado na Mesa envia:
// o navegador manda o token do Firebase e ele é conferido antes do envio.
//
//   POST /api/upload
//   Authorization: Bearer <token do Firebase>
//   { "image": "<base64>", "name": "mapa.webp" }
//   → 200 { "url": "https://i.ibb.co/..." }

import { cleanBase64 } from '../js/image-fit.js';

const IMGBB_URL = 'https://api.imgbb.com/1/upload';
const LOOKUP_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';

const fail = (res, status, error) => res.status(status).json({ error });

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

export function createUploadHandler({ fetchFn = globalThis.fetch, env = process.env } = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return fail(res, 405, 'Use POST.');
    }

    const imgbbKey = env.IMGBB_API_KEY;
    const firebaseKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY;
    if (!imgbbKey || !firebaseKey) return fail(res, 500, 'Envio de imagem não configurado no servidor.');

    const auth = String(req.headers?.authorization || '');
    const idToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!(await isSignedIn(fetchFn, idToken, firebaseKey))) return fail(res, 401, 'Entre na sua conta para enviar imagens.');

    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    const image = cleanBase64(body?.image);
    if (!image) return fail(res, 400, 'Imagem inválida ou grande demais.');

    const form = new FormData();
    form.append('key', imgbbKey);
    form.append('image', image);
    form.append('name', cleanName(body?.name));

    try {
      const r = await fetchFn(IMGBB_URL, { method: 'POST', body: form });
      const data = await r.json().catch(() => null);
      const url = data?.data?.url;
      if (!r.ok || !data?.success || typeof url !== 'string' || !url.startsWith('https://')) {
        return fail(res, 502, 'O ImgBB recusou a imagem. Tente outra.');
      }
      return res.status(200).json({ url });
    } catch {
      return fail(res, 502, 'Não foi possível falar com o ImgBB. Tente de novo.');
    }
  };
}

export default createUploadHandler();
