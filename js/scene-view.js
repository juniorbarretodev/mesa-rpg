// Cena que o mestre mostra aos jogadores (rooms/{sala}/scene), acima do tabuleiro.
// O jogador pode fechar; ela volta quando o mestre mostrar outra cena.
import { ref, onValue } from 'firebase/database';
import { rtdb } from './firebase.js';
import { SoundManager } from './sounds.js';
import { escapeHtml, safeImageUrl } from './utils.js';

const KEY = 'mesa-rpg-cena-fechada';
const closed = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(v) { try { sessionStorage.setItem(KEY, v); } catch { /* só não lembra */ } }
};

export function mountSceneView(container, roomCode) {
  let current = null;
  let first = true;

  const render = () => {
    const hidden = !current || closed.get() === String(current.shownAt);
    container.hidden = hidden;
    if (hidden) return;
    const img = safeImageUrl(current.imageUrl);
    container.innerHTML = `
      ${img ? `<img class="scene-banner-img" src="${img}" alt="">` : ''}
      <div class="scene-banner-body">
        <h3 class="scene-banner-title">${escapeHtml(current.title)}</h3>
        ${current.text ? `<p class="scene-banner-text">${escapeHtml(current.text).replace(/\n/g, '<br>')}</p>` : ''}
      </div>
      <button type="button" class="icon-btn scene-banner-close" aria-label="Fechar a cena">✕</button>`;
    container.querySelector('.scene-banner-close').addEventListener('click', () => {
      closed.set(String(current.shownAt));
      render();
    });
  };

  return onValue(ref(rtdb, `rooms/${roomCode}/scene`), (snap) => {
    const next = snap.val();
    if (next && !first && next.shownAt !== current?.shownAt) SoundManager.playNotification();
    current = next;
    first = false;
    render();
  });
}
