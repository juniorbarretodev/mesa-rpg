// Envio de imagem (foto do personagem) para o ImgBB. A Mesa guarda só o
// endereço da imagem, nunca o arquivo, então o banco continua pequeno.
// A chave vem de VITE_IMGBB_API_KEY (.env); sem ela, usa a chave atual do mapa.
import { IMGBB_API_KEY } from './map.js';

const IMGBB_URL = 'https://api.imgbb.com/1/upload';
const MAX_BYTES = 5 * 1024 * 1024;

export async function uploadImage(file) {
  if (!file?.type?.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
  if (file.size > MAX_BYTES) throw new Error('A imagem passa de 5 MB. Escolha uma menor.');

  const form = new FormData();
  form.append('key', import.meta.env?.VITE_IMGBB_API_KEY || IMGBB_API_KEY);
  form.append('image', file);

  const response = await fetch(IMGBB_URL, { method: 'POST', body: form });
  const data = await response.json().catch(() => null);
  if (!data?.success) throw new Error(data?.error?.message || 'Não foi possível enviar a imagem.');
  return data.data.url;
}
