// Adaptador do Vercel para o envio de imagens (a lógica fica em
// server/upload-core.js, a mesma usada na Netlify).
// A chave do ImgBB fica na variável IMGBB_API_KEY do painel do Vercel.

import { handleUpload, cleanName } from '../server/upload-core.js';

export { cleanName };

export function createUploadHandler({ fetchFn = globalThis.fetch, env = process.env } = {}) {
  return async function handler(req, res) {
    const out = await handleUpload({
      method: req.method,
      authorization: req.headers?.authorization,
      body: req.body,
      env,
      fetchFn
    });
    for (const [name, value] of Object.entries(out.headers)) res.setHeader(name, value);
    return res.status(out.status).json(out.body);
  };
}

export default createUploadHandler();
