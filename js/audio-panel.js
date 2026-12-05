// Botão "Som" do cabeçalho: abre um painel com volume geral, música e efeitos.
// Cada pessoa ajusta do seu jeito; o navegador lembra a escolha.

import { MasterVolume } from './audio-prefs.js';
import { MusicPlayer } from './music.js';
import { SoundManager } from './sounds.js';
import { TRACK_BY_ID } from './music-tracks.js';
import { AudioEngine } from './audio-engine.js';

const pct = (v) => String(Math.round(v * 100));

export function mountAudioPanel(button) {
  if (!button) return;
  const wrap = document.createElement('span');
  wrap.className = 'audio-ctl';
  button.replaceWith(wrap);
  wrap.appendChild(button);
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'audioPanel');

  const panel = document.createElement('div');
  panel.id = 'audioPanel';
  panel.className = 'audio-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Volume');
  panel.hidden = true;
  panel.innerHTML = `
    <label class="audio-row">
      <span class="audio-name">Geral</span>
      <input type="range" min="0" max="100" data-vol="geral" aria-label="Volume geral">
      <output data-out="geral"></output>
    </label>
    <div class="audio-row">
      <label class="audio-name"><input type="checkbox" data-on="musica"> Música</label>
      <input type="range" min="0" max="100" data-vol="musica" aria-label="Volume da música">
      <output data-out="musica"></output>
    </div>
    <div class="audio-row">
      <label class="audio-name"><input type="checkbox" data-on="efeitos"> Efeitos</label>
      <input type="range" min="0" max="100" data-vol="efeitos" aria-label="Volume dos efeitos">
      <output data-out="efeitos"></output>
    </div>
    <p class="audio-now" aria-live="polite"></p>`;
  wrap.appendChild(panel);

  const q = (sel) => panel.querySelector(sel);
  const ranges = { geral: q('[data-vol="geral"]'), musica: q('[data-vol="musica"]'), efeitos: q('[data-vol="efeitos"]') };
  const outs = { geral: q('[data-out="geral"]'), musica: q('[data-out="musica"]'), efeitos: q('[data-out="efeitos"]') };
  const checks = { musica: q('[data-on="musica"]'), efeitos: q('[data-on="efeitos"]') };

  const render = () => {
    const values = { geral: MasterVolume.value, musica: MusicPlayer.volume, efeitos: SoundManager.volume };
    for (const k of Object.keys(values)) {
      if (document.activeElement !== ranges[k]) ranges[k].value = pct(values[k]);
      outs[k].textContent = `${pct(values[k])}%`;
    }
    checks.musica.checked = MusicPlayer.enabled;
    checks.efeitos.checked = !SoundManager.muted;
    ranges.musica.disabled = !MusicPlayer.enabled;
    ranges.efeitos.disabled = SoundManager.muted;

    const silent = MasterVolume.value === 0 || (!MusicPlayer.enabled && SoundManager.muted);
    const waiting = MusicPlayer.locked && (MusicPlayer.enabled || !SoundManager.muted);
    // O texto do botão não muda de tamanho: no celular, se ele encolhe entre o
    // toque e o clique, o clique cai fora do botão e o painel não abre.
    button.classList.toggle('is-waiting', !!waiting);
    button.classList.toggle('is-muted', !waiting && silent);
    const track = MusicPlayer.wanted && TRACK_BY_ID[MusicPlayer.wanted.id];
    const now = track ? `Tocando: ${track.name}` : 'Sem música agora';
    const state = waiting ? 'toque para ouvir' : silent ? 'sem som' : now.toLowerCase();
    button.title = `Volume (${state})`;
    button.setAttribute('aria-label', `Som: ${state}`);
    q('.audio-now').textContent = !MusicPlayer.enabled ? 'Música desligada.' : `${now}.`;
  };

  ranges.geral.addEventListener('input', () => { MasterVolume.set(ranges.geral.value / 100); render(); });
  ranges.musica.addEventListener('input', () => { MusicPlayer.setVolume(ranges.musica.value / 100); render(); });
  ranges.efeitos.addEventListener('input', () => { SoundManager.setVolume(ranges.efeitos.value / 100); render(); });
  // Ao soltar, um clique de amostra para ouvir o novo volume
  ranges.efeitos.addEventListener('change', () => SoundManager.playButtonClick());
  ranges.geral.addEventListener('change', () => SoundManager.playButtonClick());
  checks.musica.addEventListener('change', () => { MusicPlayer.setEnabled(checks.musica.checked); render(); });
  checks.efeitos.addEventListener('change', () => {
    SoundManager.setMuted(!checks.efeitos.checked);
    if (checks.efeitos.checked) SoundManager.playButtonClick();
    render();
  });

  const open = (show) => {
    panel.hidden = !show;
    button.setAttribute('aria-expanded', String(show));
    if (show) { render(); ranges.geral.focus(); }
  };
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    MusicPlayer.unlock();
    open(panel.hidden);
  });
  document.addEventListener('click', (e) => { if (!panel.hidden && !wrap.contains(e.target)) open(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) { open(false); button.focus(); }
  });

  MusicPlayer.onChange(render);
  MasterVolume.onChange(render);
  AudioEngine.onChange(render);
  MusicPlayer.autoUnlock();
  render();
}
