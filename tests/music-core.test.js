import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  noteToMidi, midiToFreq, parseChord, degreeToMidi, parseLine, tokens,
  compileTrack, loopPosition, firstStep, desiredTrack
} from '../js/music-core.js';
import { TRACKS, TRACK_BY_ID } from '../js/music-tracks.js';
import { PresetMaps, musicForMap, battleTrackForMap } from '../js/assets.js';

test('notas viram números MIDI e frequências', () => {
  assert.equal(noteToMidi('A4'), 69);
  assert.equal(noteToMidi('C4'), 60);
  assert.equal(noteToMidi('F#5'), 78);
  assert.equal(noteToMidi('Bb1'), 34);
  assert.equal(noteToMidi('H2'), null);
  assert.equal(midiToFreq(69), 440);
  assert.ok(Math.abs(midiToFreq(60) - 261.63) < 0.01);
});

test('graus do acorde: tônica, terça, quinta abaixo', () => {
  const dm = parseChord('Dm');
  assert.equal(degreeToMidi(dm, 'R', 3), noteToMidi('D3'));
  assert.equal(degreeToMidi(dm, 'T', 3), noteToMidi('F3'));
  assert.equal(degreeToMidi(dm, 'T+', 3), noteToMidi('F4'));
  assert.equal(degreeToMidi(parseChord('C'), 'F-', 2), noteToMidi('G1'));
  assert.equal(degreeToMidi(parseChord('Gmaj7'), 'S', 3), noteToMidi('F#4'));
  assert.equal(degreeToMidi(parseChord('Bb'), 'R', 2), noteToMidi('Bb2'));
  assert.throws(() => parseChord('Cxyz'));
});

test('"-" segura a nota e "." é pausa', () => {
  const ev = parseLine(tokens('A4 - - . C5 | - D5'));
  assert.deepEqual(ev, [
    { step: 0, len: 3, midi: 69 },
    { step: 4, len: 2, midi: 72 },
    { step: 6, len: 1, midi: 74 }
  ]);
  assert.throws(() => parseLine(tokens('k x'), { drums: true }));
});

test('todas as faixas fecham o compasso e têm nome', () => {
  assert.ok(TRACKS.length >= 12);
  for (const t of TRACKS) {
    const c = compileTrack(t);
    assert.ok(t.name && t.mood, t.id);
    assert.ok(c.duration > 15 && c.duration < 90, `${t.id}: ${c.duration}s`);
    for (const v of c.voices) {
      assert.ok(v.events.length > 0, `${t.id}/${v.id} vazio`);
      for (const e of v.events) {
        assert.ok(e.step >= 0 && e.step + e.len <= c.totalSteps, `${t.id}/${v.id} passa do fim`);
        if (e.midi != null) assert.ok(e.midi >= 24 && e.midi <= 96, `${t.id}/${v.id} nota fora da faixa: ${e.midi}`);
      }
    }
  }
});

test('partitura com passos a mais ou a menos é recusada', () => {
  const bad = { id: 'x', bpm: 100, stepsPerBeat: 2, stepsPerBar: 4, chords: 'C G',
    voices: [{ id: 'lead', wave: 'pulse25', notes: 'C4 - - -' }] };
  assert.throws(() => compileTrack(bad), /4 passos, esperado 8/);
});

test('todos ouvem o mesmo ponto do loop', () => {
  assert.equal(loopPosition(1000, 1000, 20), 0);
  assert.equal(loopPosition(1000, 6000, 20), 5);
  assert.equal(loopPosition(1000, 26000, 20), 5);           // deu uma volta
  assert.ok(Math.abs(loopPosition(5000, 4000, 20) - 19) < 1e-9); // relógio um pouco atrás
  assert.equal(loopPosition(undefined, 4000, 20), 0);
  assert.deepEqual(firstStep(0, 0.5, 16), { step: 0, wait: 0 });
  const f = firstStep(1.2, 0.5, 16);
  assert.equal(f.step, 3);
  assert.ok(Math.abs(f.wait - 0.3) < 1e-9);
  assert.equal(firstStep(7.9, 0.5, 16).step, 0);            // volta para o início
});

test('escolha da música: mapa, batalha, fixa e silêncio', () => {
  assert.equal(desiredTrack({ mapTrack: 'taverna' }), 'taverna');
  assert.equal(desiredTrack({ mapTrack: 'taverna', battleActive: true }), 'batalha');
  assert.equal(desiredTrack({ mapTrack: 'taverna', battleActive: true, battleMusic: false }), 'taverna');
  assert.equal(desiredTrack({ mapTrack: 'dragao', battleActive: true, battleTrack: 'chefe' }), 'chefe');
  assert.equal(desiredTrack({ mode: 'fixed', fixed: 'templo', battleActive: true }), 'templo');
  assert.equal(desiredTrack({ mode: 'off', mapTrack: 'taverna' }), null);
  assert.equal(desiredTrack({ mapTrack: null }), null);
});

test('cada mapa pronto tem uma música que existe', () => {
  for (const m of PresetMaps) assert.ok(TRACK_BY_ID[m.music], `${m.id} sem música`);
  assert.equal(musicForMap('/img/maps/taverna.png'), 'taverna');
  assert.equal(musicForMap('https://mesa.exemplo/img/maps/caverna.png?v=2'), 'caverna');
  assert.equal(musicForMap('https://i.ibb.co/abc/meu-mapa.png'), null);
  assert.equal(musicForMap(null), null);
  assert.equal(battleTrackForMap('/img/maps/covil-dragao.png'), 'chefe');
  assert.equal(battleTrackForMap('/img/maps/taverna.png'), 'batalha');
  assert.ok(TRACK_BY_ID.chefe);
});
