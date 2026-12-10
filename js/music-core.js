// Núcleo da música 8-bit: transforma as partituras de js/music-tracks.js em
// notas com tempo. Funções puras, sem Web Audio: tests/music-core.test.js.
//
// Partitura: um token por passo (colcheia, semicolcheia... conforme a faixa).
//   "A4"  nota (lá da 4ª oitava)      "-"  segura a nota anterior
//   "."   pausa                        "|"  barra de compasso (só para leitura)
// Padrões de acompanhamento usam graus do acorde do compasso:
//   R tônica · T terça · F quinta · S sétima (ou oitava) · N nona · O oitava
//   sufixo "+" sobe uma oitava, "-" desce uma oitava ("F-" = quinta abaixo)
// Bateria: k bumbo · s caixa · h chimbal · d gota · w onda · b sino · f sapo · c brasa

const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Intervalos (em semitons) de cada qualidade de acorde: terça, quinta, sétima, nona
const QUALITIES = {
  '':     { T: 4, F: 7, S: 12, N: 14 },
  m:      { T: 3, F: 7, S: 12, N: 14 },
  '7':    { T: 4, F: 7, S: 10, N: 14 },
  maj7:   { T: 4, F: 7, S: 11, N: 14 },
  m7:     { T: 3, F: 7, S: 10, N: 14 },
  m9:     { T: 3, F: 7, S: 10, N: 14 },
  add9:   { T: 4, F: 7, S: 12, N: 14 },
  sus2:   { T: 2, F: 7, S: 12, N: 14 },
  sus4:   { T: 5, F: 7, S: 12, N: 14 },
  dim:    { T: 3, F: 6, S: 9,  N: 14 },
  aug:    { T: 4, F: 8, S: 12, N: 14 }
};

export const DRUMS = ['k', 's', 'h', 'd', 'w', 'b', 'f', 'c'];

export function noteToMidi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(name));
  if (!m) return null;
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + NOTE_PC[m[1]] + acc;
}

export const midiToFreq = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function parseChord(name) {
  const m = /^([A-G][#b]?)(.*)$/.exec(String(name).trim());
  if (!m || !(m[2] in QUALITIES)) throw new Error(`Acorde desconhecido: ${name}`);
  const root = m[1];
  const pc = NOTE_PC[root[0]] + (root[1] === '#' ? 1 : root[1] === 'b' ? -1 : 0);
  return { name, pc: (pc + 12) % 12, ...QUALITIES[m[2]] };
}

export const tokens = (text) => String(text || '').split(/\s+/).filter(t => t && t !== '|');

// Nota de um grau do acorde: "T+" sobre Dm na oitava 3 -> F4
export function degreeToMidi(chord, token, octave) {
  const m = /^([RTFSNO])([+-]*)$/.exec(token);
  if (!m) return null;
  const base = 12 * (octave + 1) + chord.pc;
  const interval = { R: 0, T: chord.T, F: chord.F, S: chord.S, N: chord.N, O: 12 }[m[1]];
  const shift = [...m[2]].reduce((n, c) => n + (c === '+' ? 12 : -12), 0);
  return base + interval + shift;
}

// Lista de tokens -> eventos { step, len, midi | drum }
export function parseLine(list, { chords = null, chordSteps = 0, octave = 4, drums = false } = {}) {
  const events = [];
  let last = null;
  list.forEach((tok, step) => {
    if (tok === '-') { if (last) last.len += 1; return; }
    last = null;
    if (tok === '.') return;
    if (drums) {
      if (!DRUMS.includes(tok)) throw new Error(`Bateria desconhecida: ${tok}`);
      events.push({ step, len: 1, drum: tok });
      return;
    }
    let midi = noteToMidi(tok);
    if (midi == null && chords) midi = degreeToMidi(chords[Math.floor(step / chordSteps) % chords.length], tok, octave);
    if (midi == null) throw new Error(`Nota desconhecida: ${tok}`);
    last = { step, len: 1, midi };
    events.push(last);
  });
  return events;
}

// Repete um padrão curto até cobrir a faixa inteira
export function repeatTo(list, total) {
  if (!list.length) return [];
  return Array.from({ length: total }, (_, i) => list[i % list.length]);
}

// Faixa (dados) -> { stepDur, totalSteps, duration, voices: [{...voz, events}] }
export function compileTrack(track) {
  const chordList = tokens(track.chords).map(parseChord);
  const stepsPerBar = track.stepsPerBar;
  const chordSteps = track.chordSteps || stepsPerBar;
  const totalSteps = chordList.length * chordSteps;
  const stepDur = 60 / track.bpm / track.stepsPerBeat;
  const voices = track.voices.map(v => {
    if (v.notes) {
      const list = tokens(v.notes);
      if (list.length !== totalSteps) {
        throw new Error(`${track.id}/${v.id}: ${list.length} passos, esperado ${totalSteps}`);
      }
      return { ...v, events: parseLine(list) };
    }
    const pattern = tokens(v.pattern || v.drums);
    const list = repeatTo(pattern, totalSteps);
    return {
      ...v,
      events: parseLine(list, { chords: chordList, chordSteps, octave: v.octave ?? 3, drums: Boolean(v.drums) })
    };
  });
  return { id: track.id, stepDur, totalSteps, duration: totalSteps * stepDur, voices };
}

// Onde a música deve estar agora (em segundos), para todos ouvirem no mesmo ponto
export function loopPosition(startedAtMs, nowMs, duration) {
  if (!duration || !Number.isFinite(startedAtMs)) return 0;
  const elapsed = (nowMs - startedAtMs) / 1000;
  return ((elapsed % duration) + duration) % duration;
}

// Primeiro passo a tocar a partir de uma posição, e quanto falta até ele
export function firstStep(position, stepDur, totalSteps) {
  const step = Math.max(0, Math.ceil(position / stepDur - 1e-9));
  return { step: step % totalSteps, wait: step * stepDur - position };
}

// Qual música tocar, pelas escolhas do mestre e pelo estado da mesa
// battleTrack: 'chefe' nos mapas de chefe (covil do dragão, cripta do lich)
export function desiredTrack({ mode = 'auto', fixed = null, mapTrack = null, battleActive = false, battleMusic = true, battleTrack = 'batalha' } = {}) {
  if (mode === 'off') return null;
  if (mode === 'fixed') return fixed || null;
  if (battleActive && battleMusic) return battleTrack || 'batalha';
  return mapTrack || null;
}
