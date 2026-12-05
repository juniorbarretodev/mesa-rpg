// Volume geral: multiplica a música e os efeitos. Cada pessoa ajusta o seu,
// e o navegador lembra (localStorage).

const KEY = 'mesa-rpg-volume-geral';

export const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(Number(v)) ? Number(v) : 0));

// Volume final de um som: geral × canal (música ou efeitos) × ajuste do próprio som
export const effectiveVolume = (master, channel, extra = 1) => clamp01(clamp01(master) * clamp01(channel) * clamp01(extra));

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return typeof v === 'number' ? clamp01(v) : 1;
  } catch { return 1; }
}

export const MasterVolume = {
  value: typeof localStorage === 'undefined' ? 1 : load(),
  _listeners: new Set(),
  set(v) {
    this.value = clamp01(v);
    try { localStorage.setItem(KEY, JSON.stringify(this.value)); } catch { /* sem armazenamento */ }
    this._listeners.forEach(fn => fn(this.value));
  },
  onChange(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
};
