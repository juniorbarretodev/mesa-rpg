// Contas do envio de imagem (funções puras, testadas em tests/image-fit.test.js).
//
// O envio passa por uma função do servidor: o Vercel aceita até 4,5 MB por
// pedido e a Netlify, 6 MB. O limite daqui segue o menor dos dois.
// A imagem vai em base64 (fica ~33% maior), então o arquivo precisa caber em
// UPLOAD_MAX_BYTES; maior que isso, o navegador reduz antes de enviar.

export const UPLOAD_MAX_BYTES = 3 * 1024 * 1024;   // arquivo que pode ir sem reduzir
export const INPUT_MAX_BYTES = 25 * 1024 * 1024;   // maior que isso nem tenta abrir
export const BASE64_MAX_CHARS = 4_300_000;         // margem abaixo dos 4,5 MB (o menor limite)

// Novo tamanho mantendo a proporção, com o lado maior em no máximo maxSide
export function fitWithin(width, height, maxSide) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const longest = Math.max(w, h);
  if (!maxSide || longest <= maxSide) return { width: w, height: h };
  const scale = maxSide / longest;
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

// Precisa reduzir? Arquivo grande demais ou lado maior que o pedido
export function needsShrink({ bytes, width, height, maxSide }) {
  return bytes > UPLOAD_MAX_BYTES || (!!maxSide && Math.max(width, height) > maxSide);
}

// Tamanho em bytes de um texto base64 (sem o prefixo "data:...;base64,")
export function base64Bytes(b64) {
  const s = String(b64 || '');
  const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((s.length * 3) / 4) - pad);
}

// Tira o prefixo de um data URL e confere se é base64 de verdade
export function cleanBase64(value) {
  const s = String(value || '').replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').replace(/\s+/g, '');
  if (!s || s.length > BASE64_MAX_CHARS || s.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return '';
  return s;
}
