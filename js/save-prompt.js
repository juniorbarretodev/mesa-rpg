// Aviso para o jogador: "a Bruxa usou Sopro de Fogo em você, role Destreza
// contra CD 13". Mostra quanto tempo falta; se acabar, o mestre rola por ele.
//   openSavePrompt({ by, ability, save, dc, mod, deadline, onRoll }) -> { close() }

import { escapeHtml } from './utils.js';
import { SAVE_ABILITIES } from './rules5e.js';
import { formatMod } from './character.js';
import { SoundManager } from './sounds.js';

export function openSavePrompt({ by, ability, save, dc, mod = 0, deadline, onRoll }) {
  const overlay = document.createElement('div');
  overlay.className = 'target-overlay save-overlay';
  overlay.innerHTML = `
    <div class="target-box save-box" role="alertdialog" aria-modal="true" aria-labelledby="saveTitle" aria-describedby="saveText">
      <h3 id="saveTitle" class="target-title">🛡️ Teste de resistência</h3>
      <p id="saveText" class="save-text"><b>${escapeHtml(by)}</b> usou <b>${escapeHtml(ability)}</b> em você.
        Role <b>${escapeHtml(SAVE_ABILITIES[save] || save)}</b> contra <b>CD ${Number(dc)}</b>.</p>
      <button type="button" class="btn btn-primary save-roll">
        <img class="dice-icon" src="/img/ui/dice/d20.png" alt=""> Rolar 1d20${mod ? formatMod(mod) : ''}
      </button>
      <p class="target-note save-timer" aria-live="off"></p>
    </div>`;
  document.body.appendChild(overlay);
  SoundManager.play('ui/notificacao');

  const timerEl = overlay.querySelector('.save-timer');
  const btn = overlay.querySelector('.save-roll');
  const tick = () => {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    timerEl.textContent = left ? `${left}s para rolar; depois o mestre rola por você.` : 'O mestre vai rolar por você.';
    if (!left) close();
  };
  const interval = setInterval(tick, 500);
  tick();

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(interval);
    overlay.remove();
  }

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try { await onRoll?.(); } finally { close(); }
  });
  btn.focus();
  return { close };
}
