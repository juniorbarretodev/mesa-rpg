// Trilha sonora 8-bit da Mesa RPG. Composições originais feitas para o portal,
// tocadas pelo sintetizador de js/music.js (nenhum arquivo de áudio).
// Formato da partitura: veja o cabeçalho de js/music-core.js.
//
// Vozes: lead (melodia), harm (acompanhamento), bass (baixo), drums (bateria)
// wave: pulse12 | pulse25 | pulse50 | triangle   env: sustain | pluck | pad

export const TRACKS = [
  {
    id: 'taverna', name: 'Caneco Dourado', mood: 'Taverna animada',
    bpm: 100, stepsPerBeat: 3, stepsPerBar: 6,
    chords: 'D G D A D G A D | Bm G D A Bm G A D',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.42, vib: 0.5, notes: `
        A4 F#4 A4 D5 A4 F#4 | G4 B4 D5 G5 D5 B4 | F#4 A4 D5 F#5 E5 D5 | E5 - C#5 A4 - -
        A4 F#4 A4 D5 A4 F#4 | G4 B4 D5 G5 F#5 E5 | F#5 E5 D5 C#5 B4 C#5 | D5 - - D5 . .
        F#5 - D5 B4 D5 F#5 | G5 F#5 E5 D5 B4 G4 | F#4 A4 D5 F#5 A5 F#5 | E5 - - C#5 - -
        D5 F#5 B5 A5 F#5 D5 | G5 - E5 B4 - E5 | A4 C#5 E5 G5 F#5 E5 | D5 - - . . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.16, octave: 3, pattern: '. T - . F -' },
      { id: 'bass', wave: 'triangle', vol: 0.75, octave: 2, pattern: 'R - - F - -' },
      { id: 'drums', vol: 0.4, drums: 'k . h s . h' }
    ]
  },
  {
    id: 'floresta', name: 'Trilha das Folhas', mood: 'Floresta tranquila',
    bpm: 84, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.35, mix: 0.3 },
    chords: 'Gmaj7 Em7 Cmaj7 Dsus2 Gmaj7 Em7 Cmaj7 D | Cmaj7 Bm7 Am7 D Cmaj7 Bm7 Am7 D',
    voices: [
      { id: 'lead', wave: 'pulse50', vol: 0.3, vib: 1, echo: true, env: 'pad', notes: `
        B4 - - - A4 - D5 - | B4 - - - - - . . | E5 - - - D5 - B4 - | A4 - - - - - . .
        B4 - D5 - F#5 - - - | E5 - D5 - B4 - - - | G4 - A4 - B4 - E5 - | F#5 - - - - - . .
        E5 - - - G5 - - - | F#5 - - - D5 - - - | E5 - - - C5 - D5 - | A4 - - - - - . .
        G4 - B4 - E5 - - - | D5 - - - F#5 - - - | E5 - D5 - C5 - A4 - | A4 - - - F#4 - - -` },
      { id: 'harm', wave: 'pulse12', vol: 0.18, octave: 3, env: 'pluck', echo: true, pattern: 'R F S T+ F+ T+ S F' },
      { id: 'bass', wave: 'triangle', vol: 0.6, octave: 2, pattern: 'R - - - F - - -' },
      { id: 'drums', vol: 0.18, drums: '. . h . . . h .' }
    ]
  },
  {
    id: 'masmorra', name: 'Pedras Frias', mood: 'Masmorra sombria',
    bpm: 66, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.45, mix: 0.35 },
    chords: 'Dm Dm Bb A Dm Dm Bb A | Gm Dm Eb A Gm Dm Eb A',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.3, vib: 0.6, echo: true, notes: `
        D5 - - - . . . . | . . F5 - E5 - . . | D5 - - - - - . . | C#5 - - - - - - -
        A4 - - - . . . . | . . C5 - Bb4 - . . | A4 - - - G4 - . . | A4 - - - - - - -
        Bb4 - - - . . . . | A4 - - - F4 - . . | G4 - - - Bb4 - - - | A4 - - - C#5 - - -
        D5 - - - . . Bb4 - | A4 - - - . . F4 - | Eb5 - - - D5 - - - | C#5 - - - - - - -` },
      { id: 'harm', wave: 'pulse12', vol: 0.15, octave: 4, echo: true, pattern: 'R - T - F - T -' },
      { id: 'bass', wave: 'triangle', vol: 0.75, octave: 2, env: 'pad', pattern: 'R - - - - - - -' },
      { id: 'drums', vol: 0.35, echo: true, drums: 'k . . . . . . . | . . . . . . . . | k . . . . . d . | . . . . . . . .' }
    ]
  },
  {
    id: 'caverna', name: 'Ecos da Pedra', mood: 'Caverna misteriosa',
    bpm: 76, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.5, mix: 0.4 },
    chords: 'Em C Em D Em C Em D | Am Em C B Am Em C B',
    voices: [
      { id: 'lead', wave: 'pulse12', vol: 0.32, env: 'pluck', echo: true, notes: `
        E5 . . B4 . . . . | G5 . . E5 . . D5 . | B4 . . . . . . . | A4 . . F#5 . . E5 .
        E5 . . B4 . . G5 . | E5 . . . D5 . . . | B4 . . G4 . . A4 . | F#4 . . . . . . .
        C5 . . E5 . . A5 . | G5 . . . B4 . . . | E5 . . G5 . . B5 . | F#5 . . D#5 . . B4 .
        A4 . . C5 . . E5 . | D5 . . B4 . . G4 . | E4 . . G4 . . B4 . | D#5 . . . . . . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.1, octave: 3, env: 'pad', pattern: 'T - - - - - - -' },
      { id: 'bass', wave: 'triangle', vol: 0.65, octave: 2, env: 'pad', pattern: 'R - - - - - - -' },
      { id: 'drums', vol: 0.3, echo: true, drums: '. . . . . . . . | . . . d . . . . | . . . . . . . . | . . . . . . d .' }
    ]
  },
  {
    id: 'praca', name: 'Dia de Feira', mood: 'Vila movimentada',
    bpm: 116, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'C F G C C F G C | F C G Am F C G C',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.38, vib: 0.4, notes: `
        E5 - G5 - C6 - G5 - | A5 - F5 - C5 - F5 - | D5 E5 F5 D5 B4 - G4 - | C5 - E5 - C5 - . .
        E5 - G5 - C6 - E6 - | D6 - C6 - A5 - F5 - | G5 F5 E5 D5 B4 - D5 - | C5 - - - . . . .
        A5 - - A5 G5 - F5 - | E5 - - E5 D5 - C5 - | D5 - G5 - B5 - G5 - | A5 - E5 - C5 - A4 -
        F5 - A5 - C6 - A5 - | G5 - E5 - C5 - E5 - | D5 - B4 - G4 - B4 D5 | C5 - - - . . . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.15, octave: 4, pattern: '. T . F . T . F' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, pattern: 'R - F- - R - F- -' },
      { id: 'drums', vol: 0.4, drums: 'k h s h k h s h' }
    ]
  },
  {
    id: 'cemiterio', name: 'Velas ao Luar', mood: 'Cemitério à noite',
    bpm: 84, stepsPerBeat: 2, stepsPerBar: 6,
    echo: { steps: 2, feedback: 0.4, mix: 0.35 },
    chords: 'Am Am E E Am Am Dm E | F C Dm Am F C E Am',
    voices: [
      { id: 'lead', wave: 'pulse12', vol: 0.45, env: 'pluck', echo: true, notes: `
        E5 - A5 - C6 - | B5 - A5 - E5 - | G#5 - - - B5 - | E5 - - - . .
        E5 - A5 - C6 - | E6 - D6 - C6 - | D6 - A5 - F5 - | G#5 - - - . .
        F5 - A5 - C6 - | E5 - G5 - C6 - | F5 - A5 - D6 - | C6 - B5 - A5 -
        A5 - G5 - F5 - | E5 - G5 - E5 - | D5 - B4 - G#4 - | A4 - - - . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.17, octave: 4, pattern: '. . T - F -' },
      { id: 'bass', wave: 'triangle', vol: 0.85, octave: 2, pattern: 'R - . . . .' }
    ]
  },
  {
    id: 'porto', name: 'Maré Alta', mood: 'Porto e cais',
    bpm: 104, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'Am Am G G Am Am Em Am | C G Am Em C G Em Am',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.38, vib: 0.5, notes: `
        E5 - - E5 D5 - C5 - | B4 - A4 - B4 - C5 - | D5 - - D5 B4 - G4 - | D5 - - - B4 - . .
        E5 - - E5 G5 - E5 - | D5 - C5 - B4 - A4 - | B4 - G4 - E4 - G4 - | A4 - - - . . . .
        G5 - - G5 E5 - C5 - | D5 - - - B4 - G4 - | C5 - E5 - A5 - G5 - | E5 - - - B4 - . .
        E5 - G5 - E5 - C5 - | D5 - B4 - G4 - B4 - | G4 - B4 - E5 - D5 - | C5 - B4 - A4 - . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.15, octave: 3, pattern: '. T . F . T . F' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, pattern: 'R - - - F- - - -' },
      { id: 'drums', vol: 0.35, drums: 'k . h . s . h . | w . h . s . h .' }
    ]
  },
  {
    id: 'templo', name: 'Luz do Santuário', mood: 'Templo sagrado',
    bpm: 60, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 4, feedback: 0.4, mix: 0.35 },
    chords: 'F G F C F G Dm C | Bb F G C Bb F Gm C',
    voices: [
      { id: 'lead', wave: 'pulse50', vol: 0.28, vib: 0.8, env: 'pad', echo: true, notes: `
        A4 - - - C5 - - - | B4 - - - D5 - - - | C5 - - - A4 - - - | G4 - - - - - - -
        A4 - - - F5 - - - | D5 - - - B4 - - - | A4 - - - D5 - - - | C5 - - - - - - -
        D5 - - - F5 - - - | C5 - - - A4 - - - | B4 - - - D5 - - - | E5 - - - - - - -
        F5 - - - D5 - - - | C5 - - - A4 - - - | Bb4 - - - G4 - - - | G4 - - - E4 - - -` },
      { id: 'harm', wave: 'pulse25', vol: 0.13, octave: 3, env: 'pad', echo: true, pattern: 'T - - - F - - -' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, env: 'pad', pattern: 'R - - - - - - -' },
      { id: 'drums', vol: 0.35, echo: true, drums: 'b . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .' }
    ]
  },
  {
    id: 'castelo', name: 'Salão do Trono', mood: 'Castelo e realeza',
    bpm: 96, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'Bb Eb Bb F Bb Eb F Bb | Gm Cm F Bb Gm Eb F Bb',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.4, vib: 0.5, notes: `
        F4 - Bb4 - D5 - - F5 | Eb5 - - - G5 - Eb5 - | D5 - - F5 Bb5 - F5 - | C5 - - - - - . .
        F4 - Bb4 - D5 - - F5 | G5 - - Eb5 C5 - Eb5 - | D5 - C5 - A4 - C5 - | Bb4 - - - . . . .
        D5 - - - Bb4 - G4 - | Eb5 - - - C5 - G4 - | F5 - - - C5 - A4 - | Bb4 - D5 - F5 - - -
        G5 - - - D5 - Bb4 - | Eb5 - G5 - Bb5 - - - | A5 - - - F5 - C5 - | Bb5 - - - - - . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.15, octave: 3, pattern: 'T . F . T . F .' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, pattern: 'R - F- - R - F- -' },
      { id: 'drums', vol: 0.4, drums: 'k . s s k . s .' }
    ]
  },
  {
    id: 'pantano', name: 'Brejo Escuro', mood: 'Pântano traiçoeiro',
    bpm: 72, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.4, mix: 0.3 },
    chords: 'Cm Cm Ab Ab Fm Fm G G | Cm Cm Ab Ab Db Db G G',
    voices: [
      { id: 'lead', wave: 'pulse12', vol: 0.3, vib: 1.2, echo: true, notes: `
        G4 - - Ab4 G4 - - - | Eb4 - - - . . . . | C5 - - Db5 C5 - - - | Ab4 - - - . . . .
        F4 - Ab4 - C5 - B4 - | C5 - - - Ab4 - - - | B4 - - - D5 - - - | F5 - - - D5 - B4 -
        C5 - - - Eb5 - D5 - | C5 - G4 - - - . . | Eb5 - - - C5 - Ab4 - | G4 - - - . . . .
        F4 - Ab4 - Db5 - - - | C5 - - - Ab4 - - - | B4 - - - G4 - - - | D5 - - - B4 - . .` },
      { id: 'harm', wave: 'pulse25', vol: 0.1, octave: 3, env: 'pad', pattern: 'R - - - T - - -' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, env: 'pad', pattern: 'R - - - - - - -' },
      { id: 'drums', vol: 0.35, drums: '. . f . . . . . | . . . . f . f . | . . . . . . d . | . f . . . . . .' }
    ]
  },
  {
    id: 'acampamento', name: 'Brasas e Estrelas', mood: 'Acampamento à noite',
    bpm: 56, stepsPerBeat: 3, stepsPerBar: 6,
    echo: { steps: 3, feedback: 0.3, mix: 0.25 },
    chords: 'G C G D G C D G | Em C G D Em C D G',
    voices: [
      { id: 'lead', wave: 'pulse50', vol: 0.28, vib: 0.8, env: 'pad', echo: true, notes: `
        B4 - - D5 - - | E5 - D5 C5 - - | B4 - - G4 - - | A4 - - - - -
        B4 - - D5 - G5 | G5 - E5 C5 - - | D5 - - C5 B4 A4 | G4 - - - - -
        G4 - B4 E5 - - | E5 - D5 C5 - - | D5 - - B4 - - | A4 - - F#4 - -
        E4 - G4 B4 - - | C5 - B4 A4 - - | A4 - - D5 - C5 | B4 - - - - -` },
      { id: 'harm', wave: 'pulse12', vol: 0.15, octave: 3, env: 'pluck', pattern: 'R F T+ O T+ F' },
      { id: 'bass', wave: 'triangle', vol: 0.6, octave: 2, pattern: 'R - - . . .' },
      { id: 'drums', vol: 0.3, drums: '. c . . . c | . . c . . . | c . . . c . | . . . c . .' }
    ]
  },
  {
    id: 'batalha', name: 'Lâminas Cruzadas', mood: 'Batalha',
    bpm: 152, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'Em Em C D Em Em C B | Am Am Em Em C D B7 B',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.36, vib: 0.4, notes: `
        E5 - E5 G5 B5 - G5 E5 | F#5 - E5 D5 E5 - - - | G5 - - G5 E5 - C5 - | D5 - F#5 - A5 - F#5 -
        E5 - E5 G5 B5 - E6 - | D6 - B5 - G5 - E5 - | G5 - E5 - C5 - E5 - | D#5 - - - F#5 - B5 -
        A5 - - A5 G5 - E5 - | C6 - B5 - A5 - - - | B5 - - B5 G5 - E5 - | G5 - F#5 - E5 - - -
        E5 - G5 - C6 - B5 - | A5 - F#5 - D5 - A5 - | B5 - - - A5 - G5 - | F#5 - - - D#5 - B4 -` },
      { id: 'harm', wave: 'pulse12', vol: 0.15, octave: 4, pattern: 'R T F T R T F T' },
      { id: 'bass', wave: 'triangle', vol: 0.75, octave: 2, pattern: 'R R+ R R+ R R+ R R+' },
      { id: 'drums', vol: 0.45, drums: 'k h s h k k s h' }
    ]
  },
  // ---------- Lote 2: músicas dos mapas novos ----------
  {
    id: 'dragao', name: 'Brasa do Dragão', mood: 'Covil do dragão',
    bpm: 88, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.35, mix: 0.25 },
    chords: 'Cm Cm Ab G Cm Cm Ab G | Fm Cm Ab G Fm Cm Db G',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.36, vib: 0.5, echo: true, notes: `
        C5 - - - Eb5 - D5 C5 | G4 - - - . . G4 Ab4 | C5 - - - Eb5 - Ab5 - | G5 - - - F5 - D5 B4
        C5 - - - Eb5 - G5 - | C6 - - - Bb5 - G5 - | Ab5 - G5 - F5 - Eb5 - | D5 - - - B4 - - -
        F5 - - - Ab5 - G5 F5 | Eb5 - - - G5 - - - | Ab5 - - - C6 - Bb5 Ab5 | G5 - - - D5 - B4 -
        C5 - F5 - Ab5 - C6 - | Bb5 - G5 - Eb5 - C5 - | Db5 - F5 - Ab5 - F5 - | G5 - - - B4 - D5 -` },
      { id: 'harm', wave: 'pulse12', vol: 0.14, octave: 3, pattern: 'R - F - O - F -' },
      { id: 'bass', wave: 'triangle', vol: 0.8, octave: 2, pattern: 'R - R - R - F- -' },
      { id: 'drums', vol: 0.42, drums: 'k . . k s . . . | k . k . s . . d' }
    ]
  },
  {
    id: 'lich', name: 'Coroa de Ossos', mood: 'Cripta do lich',
    bpm: 60, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.5, mix: 0.4 },
    chords: 'Am Am F E Am Am Dm E | Dm Am Bdim E Dm Am F E',
    voices: [
      { id: 'lead', wave: 'pulse12', vol: 0.42, env: 'pluck', echo: true, notes: `
        A4 . . C5 . . E5 . | D#5 . . E5 . . . . | F5 . . E5 . . C5 . | B4 . . G#4 . . . .
        A4 . . E5 . . A5 . | G#5 . . A5 . . E5 . | F5 . . D5 . . A4 . | G#4 . . B4 . . E5 .
        D5 . . F5 . . A5 . | C6 . . B5 . . A5 . | F5 . . D5 . . B4 . | G#4 . . . E4 . . .
        A4 . . D5 . . F5 . | E5 . . C5 . . A4 . | C5 . . A4 . . F4 . | G#4 . . . . . . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.11, octave: 3, env: 'pad', pattern: 'T - - - - - - -' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, env: 'pad', pattern: 'R - - - - - - -' },
      { id: 'drums', vol: 0.3, echo: true, drums: '. . . . . . . . | b . . . . . . . | . . . . . . . . | . . . . d . . .' }
    ]
  },
  {
    id: 'vampiro', name: 'Valsa da Meia-Noite', mood: 'Mansão do vampiro',
    bpm: 96, stepsPerBeat: 2, stepsPerBar: 6,
    echo: { steps: 2, feedback: 0.3, mix: 0.25 },
    chords: 'Em B7 Em Am Em B7 Em Em | Am Em B7 Em Am Em B7 Em',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.38, vib: 0.9, echo: true, notes: `
        E5 - - - G5 B5 | A5 - - - F#5 D#5 | E5 - - - B4 - | C5 - E5 - A5 -
        G5 - - - F#5 E5 | D#5 - F#5 - B5 - | E5 - - - - - | . . B4 - E5 -
        A5 - - - C6 B5 | G5 - - - E5 - | F#5 - D#5 - B4 - | E5 - G5 - B5 -
        C6 - - - B5 A5 | G5 - - - B4 - | D#5 - E5 - F#5 - | E5 - - - . .` },
      { id: 'harm', wave: 'pulse12', vol: 0.15, octave: 4, pattern: '. . T - F -' },
      { id: 'bass', wave: 'triangle', vol: 0.75, octave: 2, pattern: 'R - . . . .' },
      { id: 'drums', vol: 0.18, drums: 'k . h . h .' }
    ]
  },
  {
    id: 'rio', name: 'Toada do Rio', mood: 'Rio amazônico',
    bpm: 104, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'G G C D G G C D | Em C G D Em C D G',
    voices: [
      { id: 'lead', wave: 'pulse50', vol: 0.32, vib: 0.7, notes: `
        D5 - B4 - D5 - G5 - | F#5 - E5 - D5 - - - | E5 - G5 - E5 - C5 - | D5 - - - A4 - - -
        B4 - D5 - G5 - B5 - | A5 - G5 - F#5 - G5 - | E5 - D5 - C5 - E5 - | D5 - - - . . D5 -
        E5 - G5 - B5 - - - | A5 - G5 - E5 - - - | D5 - G5 - B5 - G5 - | A5 - - - F#5 - - -
        G5 - E5 - B4 - E5 - | G5 - E5 - C5 - E5 - | F#5 - A5 - D6 - C6 - | B5 - - - G5 - . .` },
      { id: 'harm', wave: 'pulse25', vol: 0.15, octave: 3, env: 'pluck', pattern: '. T . F . T . F' },
      { id: 'bass', wave: 'triangle', vol: 0.75, octave: 2, pattern: 'R - - R F- - - -' },
      { id: 'drums', vol: 0.42, drums: 'k . s k . k s .' }
    ]
  },
  {
    id: 'corte', name: 'Minueto da Corte', mood: 'Baile e teatro',
    bpm: 104, stepsPerBeat: 2, stepsPerBar: 6,
    chords: 'D A D G D A D D | G D A D G D A D',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.36, vib: 0.4, notes: `
        A4 - D5 - F#5 - | E5 - C#5 - A4 - | F#5 - A5 - D6 - | B5 - G5 - D5 -
        A5 - F#5 - D5 - | C#5 D5 E5 - A4 - | D5 - F#5 - E5 D5 | D5 - - - . .
        G5 - B5 - D6 - | A5 - F#5 - D5 - | E5 - A5 - C#6 - | D6 - A5 - F#5 -
        B5 A5 G5 - D5 - | F#5 E5 D5 - A4 - | B4 C#5 E5 - C#5 - | D5 - - - . .` },
      { id: 'harm', wave: 'pulse12', vol: 0.16, octave: 4, env: 'pluck', pattern: 'R . T . F .' },
      { id: 'bass', wave: 'triangle', vol: 0.7, octave: 2, pattern: 'R - - - F- -' }
    ]
  },
  {
    id: 'estrada', name: 'Baião da Estrada', mood: 'Vilarejo do interior',
    bpm: 112, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'G G F G G G F G | C C G G D C G G',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.38, vib: 0.5, notes: `
        G4 - B4 D5 . F5 - E5 | D5 - - - B4 - G4 - | A4 - C5 F5 . A5 - G5 | F5 - - - D5 - B4 -
        G4 - B4 D5 . G5 - F5 | E5 - D5 - B4 - D5 - | C5 - A4 - F4 - A4 - | G4 - - - . . . .
        E5 - G5 - C6 - Bb5 - | A5 - G5 - E5 - - - | D5 - G5 - B5 - A5 - | G5 - F5 - D5 - - -
        F#5 - A5 - D6 - C6 - | Bb5 - A5 - G5 - E5 - | F5 - D5 - B4 - D5 - | G5 - - - . . . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.14, octave: 3, env: 'pluck', pattern: '. T . F . T . F' },
      { id: 'bass', wave: 'triangle', vol: 0.78, octave: 2, pattern: 'R - - R - - F- -' },
      { id: 'drums', vol: 0.4, drums: 'k h h k h h s h' }
    ]
  },
  {
    id: 'fadas', name: 'Sino das Fadas', mood: 'Bosque das fadas',
    bpm: 90, stepsPerBeat: 2, stepsPerBar: 8,
    echo: { steps: 3, feedback: 0.45, mix: 0.35 },
    chords: 'F G F G Dm C Bb C | F G Am G F G C C',
    voices: [
      { id: 'lead', wave: 'pulse12', vol: 0.34, env: 'pluck', echo: true, notes: `
        C6 . A5 . F5 . A5 . | B5 . G5 . D5 . G5 . | C6 . F6 . E6 . C6 . | D6 . B5 . G5 . . .
        A5 . F5 . D5 . F5 . | G5 . E5 . C5 . E5 . | F5 . D5 . Bb4 . D5 . | E5 . G5 . C6 . . .
        A5 . C6 . F6 . C6 . | B5 . D6 . G6 . D6 . | C6 . A5 . E5 . A5 . | B5 . G5 . D5 . B4 .
        A4 . C5 . F5 . A5 . | B5 . D6 . B5 . G5 . | E5 . G5 . C6 . E6 . | C6 . . . . . . .` },
      { id: 'harm', wave: 'pulse50', vol: 0.1, octave: 4, env: 'pad', echo: true, pattern: 'T - - - F - - -' },
      { id: 'bass', wave: 'triangle', vol: 0.55, octave: 2, env: 'pad', pattern: 'R - - - F- - - -' },
      { id: 'drums', vol: 0.15, drums: '. . h . . . h .' }
    ]
  },
  {
    id: 'anoes', name: 'Martelo e Bigorna', mood: 'Mina e forja',
    bpm: 108, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'Dm Dm C Dm Dm Dm C Am | Bb C Dm Dm Bb C A A',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.38, vib: 0.3, notes: `
        D5 - - D5 F5 - A5 - | G5 - F5 - E5 - D5 - | E5 - - E5 G5 - C6 - | A5 - - - F5 - D5 -
        D5 - - D5 A5 - D6 - | C6 - A5 - F5 - A5 - | G5 - E5 - C5 - E5 - | A4 - - - . . . .
        F5 - - F5 Bb5 - D6 - | C6 - - C6 G5 - E5 - | F5 - A5 - D6 - A5 - | F5 - - - D5 - - -
        D5 - F5 - Bb5 - A5 - | G5 - E5 - C5 - E5 - | C#5 - E5 - A5 - G5 - | E5 - - - C#5 - - -` },
      { id: 'harm', wave: 'pulse12', vol: 0.15, octave: 3, pattern: 'R . F . R . F .' },
      { id: 'bass', wave: 'triangle', vol: 0.8, octave: 2, pattern: 'R - R - R - F- -' },
      { id: 'drums', vol: 0.42, drums: 'k . b . s . k b' }
    ]
  },
  {
    id: 'chefe', name: 'Fúria Ancestral', mood: 'Batalha contra chefe',
    bpm: 160, stepsPerBeat: 2, stepsPerBar: 8,
    chords: 'Em F Em F Em F G B | Am Em F B Am Em F B',
    voices: [
      { id: 'lead', wave: 'pulse25', vol: 0.36, vib: 0.4, notes: `
        E5 - B4 - E5 G5 B5 - | C6 - A5 - F5 - A5 - | B5 - G5 - E5 - G5 - | A5 - F5 - C5 - F5 -
        E5 E5 G5 E5 B5 - E6 - | F6 - E6 - C6 - A5 - | B5 - D6 - G6 - D6 - | D#6 - B5 - F#5 - D#5 -
        E5 - A5 - C6 - A5 - | B5 - G5 - E5 - G5 - | A5 - C6 - F6 - C6 - | B5 - - - D#6 - F#6 -
        E6 - C6 - A5 - C6 - | B5 - G5 - E5 - B4 - | C6 - A5 - F5 - C5 - | B4 - D#5 - F#5 - B5 -` },
      { id: 'harm', wave: 'pulse12', vol: 0.15, octave: 4, pattern: 'R T F T R T F T' },
      { id: 'bass', wave: 'triangle', vol: 0.8, octave: 2, pattern: 'R R+ R R+ R R+ R R+' },
      { id: 'drums', vol: 0.48, drums: 'k h s h k k s s' }
    ]
  }
];

export const TRACK_BY_ID = Object.fromEntries(TRACKS.map(t => [t.id, t]));
