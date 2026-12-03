// Configuração de serviços externos lida do .env (via Vite).
// Atenção: variáveis VITE_* são embutidas no bundle do cliente —
// isso mantém a chave fora do repositório, mas não fora do navegador.

export const IMGBB_API_KEY = import.meta.env.VITE_IMGBB_API_KEY || '';
export const IMGBB_URL = 'https://api.imgbb.com/1/upload';
export const IMGBB_MISSING_KEY_MESSAGE = 'Configure VITE_IMGBB_API_KEY no .env';

export function hasImgbbKey() {
  return IMGBB_API_KEY.trim().length > 0;
}
