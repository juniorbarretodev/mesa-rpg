// Envio de imagens (mapas e fotos) para o ImgBB. A Mesa guarda só o endereço
// da imagem, nunca o arquivo, então o banco continua pequeno.
//
// O navegador não conhece a chave do ImgBB: manda a imagem para a função
// /api/upload (função do servidor, na Netlify ou no Vercel) com o token de quem está logado,
// e a função faz o envio. Imagem grande é reduzida aqui antes de sair.
//
// Rodando local (npm run dev), não existe /api: se houver VITE_IMGBB_API_KEY
// no .env, envia direto. Esse trecho some do build de produção.
import { auth } from './firebase.js';
import { fitWithin, needsShrink, UPLOAD_MAX_BYTES, INPUT_MAX_BYTES } from './image-fit.js';

// Lado maior de fotos de personagem e perfil (mapas não têm limite de lado)
export const AVATAR_SIDE = 512;

export async function uploadImage(file, { maxSide = 0 } = {}) {
  if (!file?.type?.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
  if (file.size > INPUT_MAX_BYTES) throw new Error('A imagem passa de 25 MB. Escolha uma menor.');

  const blob = await prepareImage(file, maxSide);
  const image = await toBase64(blob);
  const name = file.name || 'imagem';

  if (import.meta.env.DEV) {
    const devKey = import.meta.env.VITE_IMGBB_API_KEY;
    if (devKey) return uploadDirect(devKey, image, name);
  }

  const user = auth?.currentUser;
  if (!user) throw new Error('Entre na sua conta para enviar imagens.');
  const token = await user.getIdToken();

  let response;
  try {
    response = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ image, name })
    });
  } catch {
    throw new Error('Sem conexão para enviar a imagem.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.url) {
    if (response.status === 404 && import.meta.env.DEV) {
      throw new Error('Rodando local não há /api: ponha VITE_IMGBB_API_KEY no .env para testar o envio.');
    }
    throw new Error(data?.error || 'Não foi possível enviar a imagem.');
  }
  return data.url;
}

// Só desenvolvimento local (no build, import.meta.env.DEV vira false e isto não é chamado)
async function uploadDirect(key, image, name) {
  const form = new FormData();
  form.append('key', key);
  form.append('image', image);
  form.append('name', name.replace(/\.[a-z0-9]+$/i, ''));
  const response = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: form });
  const data = await response.json().catch(() => null);
  if (!data?.success) throw new Error(data?.error?.message || 'Não foi possível enviar a imagem.');
  return data.data.url;
}

// Reduz a imagem se ela passar do limite de envio ou do lado pedido.
// GIF só é mexido se for grande demais (reduzir tira a animação).
async function prepareImage(file, maxSide) {
  const isGif = file.type === 'image/gif';
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    if (file.size <= UPLOAD_MAX_BYTES) return file;
    throw new Error('Não consegui abrir essa imagem. Tente PNG, JPG ou WebP.');
  }

  const { width, height } = bitmap;
  if (!needsShrink({ bytes: file.size, width, height, maxSide: isGif ? 0 : maxSide })) {
    bitmap.close?.();
    return file;
  }

  let side = maxSide || Math.max(width, height);
  try {
    for (let i = 0; i < 6; i++) {
      const size = fitWithin(width, height, side);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.getContext('2d').drawImage(bitmap, 0, 0, size.width, size.height);
      const blob = await encode(canvas);
      if (blob && blob.size <= UPLOAD_MAX_BYTES) return blob;
      side = Math.round(Math.max(size.width, size.height) * 0.75);
    }
  } finally {
    bitmap.close?.();
  }
  throw new Error('Não consegui deixar a imagem pequena o bastante. Escolha outra.');
}

// WebP mantém a transparência; navegador que não gera WebP devolve PNG, aí vai JPEG
async function encode(canvas) {
  const toBlob = (type, quality) => new Promise(r => canvas.toBlob(r, type, quality));
  const webp = await toBlob('image/webp', 0.85);
  if (webp?.type === 'image/webp') return webp;
  return toBlob('image/jpeg', 0.88);
}

function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(new Error('Não consegui ler a imagem.'));
    reader.readAsDataURL(blob);
  });
}
