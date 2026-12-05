import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clamp01, effectiveVolume, MasterVolume } from '../js/audio-prefs.js';

test('volume final = geral × canal × ajuste do som', () => {
  assert.equal(effectiveVolume(1, 1), 1);
  assert.equal(effectiveVolume(0.5, 0.5), 0.25);
  assert.equal(effectiveVolume(0.5, 1, 0.8), 0.4);
  assert.equal(effectiveVolume(0, 1), 0);           // geral no zero cala tudo
  assert.equal(effectiveVolume(2, 1), 1);           // nunca passa de 100%
  assert.equal(effectiveVolume(1, -1), 0);
  assert.equal(clamp01('abc'), 0);
});

test('volume geral avisa quem está ouvindo', () => {
  const seen = [];
  const off = MasterVolume.onChange(v => seen.push(v));
  MasterVolume.set(0.3);
  MasterVolume.set(5);
  off();
  MasterVolume.set(1);
  assert.deepEqual(seen, [0.3, 1]);
});
