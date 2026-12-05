// Utilitários compartilhados de renderização segura.
//
// Todo texto vindo de outros usuários (chat, nicks, nomes de tokens) passa
// por escapeHtml antes de ir para innerHTML, evitando XSS — ex.: um jogador
// enviando `<img src=x onerror=...>` no chat executaria código no navegador
// de todos os outros participantes da sala.

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, ch => HTML_ESCAPES[ch]);
}

// Escapa o texto e depois aplica um markdown mínimo: **negrito**.
// As mensagens do sistema de batalha já usam **...** e antes apareciam com
// os asteriscos crus no chat.
export function formatChatText(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// Só aceita URLs http(s), data:image ou caminhos do próprio site ("/img/...")
// para usar em src de <img>.
export function safeImageUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed) || /^\/(?![\/\\])/.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return '';
}
