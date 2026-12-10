// Testes das regras do Firestore no emulador oficial do Firebase.
// Rode com: npm run test:regras  (precisa de Java; baixa o emulador na 1ª vez)
//
// Simulam o caminho real de quem entra na mesa: ler a sala pelo código,
// entrar na lista de jogadores, criar a ficha e ver as fichas do grupo.
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

const ROOM = 'DRAGO';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-mesa-rpg',
    firestore: { rules: readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8') }
  });
});
after(() => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'rooms', ROOM), { name: 'A Maldição', masterId: 'mestre', code: ROOM, status: 'playing' });
    await setDoc(doc(db, 'rooms', ROOM, 'players', 'mestre'), { nick: 'Mestre', role: 'player' });
    await setDoc(doc(db, 'rooms', ROOM, 'players', 'lia'), { nick: 'Lia', role: 'player' });
    await setDoc(doc(db, 'sheets', ROOM, 'players', 'lia'), { name: 'Lia', hp: 10, hpMax: 18, reviewed: false });
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();

test('jogador novo lê a sala pelo código e entra na mesa', async () => {
  const db = as('kael');
  await assertSucceeds(getDoc(doc(db, 'rooms', ROOM)));
  await assertSucceeds(setDoc(doc(db, 'rooms', ROOM, 'players', 'kael'), { nick: 'Kael', role: 'player', online: true }, { merge: true }));
  await assertSucceeds(setDoc(doc(db, 'sheets', ROOM, 'players', 'kael'), { name: 'Kael', hp: 16, hpMax: 16, reviewed: false }));
  await assertSucceeds(getDoc(doc(db, 'sheets', ROOM, 'players', 'lia')));   // vê o grupo
});

test('quem não está logado não lê nada', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'rooms', ROOM)));
  await assertFails(getDoc(doc(db, 'sheets', ROOM, 'players', 'lia')));
});

test('abre sala, jogador e perfil pelo id, mas não lista (não dá para garimpar códigos)', async () => {
  const db = as('kael');
  await assertSucceeds(getDoc(doc(db, 'rooms', ROOM)));
  await assertSucceeds(getDoc(doc(db, 'rooms', ROOM, 'players', 'lia')));
  await assertSucceeds(getDoc(doc(db, 'users', 'lia')));
  await assertFails(getDocs(collection(db, 'rooms')));
  await assertFails(getDocs(collection(db, 'rooms', ROOM, 'players')));
  await assertFails(getDocs(collection(db, 'users')));
  // A lista de fichas da mesa continua (faixa do grupo e iniciativa)
  await assertSucceeds(getDocs(collection(as('lia'), 'sheets', ROOM, 'players')));
});

test('ninguém escreve o registro de outro jogador, só o mestre', async () => {
  await assertFails(setDoc(doc(as('kael'), 'rooms', ROOM, 'players', 'lia'), { nick: 'hackeado' }));
  await assertFails(setDoc(doc(as('lia'), 'rooms', ROOM, 'players', 'mestre'), { role: 'master' }));
  await assertSucceeds(setDoc(doc(as('mestre'), 'rooms', ROOM, 'players', 'lia'), { online: false }, { merge: true }));
});

test('só o mestre muda a sala; ninguém cria sala em nome de outro', async () => {
  await assertFails(updateDoc(doc(as('lia'), 'rooms', ROOM), { status: 'closed' }));
  await assertSucceeds(updateDoc(doc(as('mestre'), 'rooms', ROOM), { status: 'closed' }));
  await assertFails(setDoc(doc(as('lia'), 'rooms', 'NOVA1'), { masterId: 'mestre' }));
  await assertSucceeds(setDoc(doc(as('lia'), 'rooms', 'NOVA1'), { masterId: 'lia', status: 'waiting' }));
});

test('fichas: intruso não lê; jogador não se aprova nem passa da vida máxima', async () => {
  await assertFails(getDoc(doc(as('intruso'), 'sheets', ROOM, 'players', 'lia')));
  const lia = doc(as('lia'), 'sheets', ROOM, 'players', 'lia');
  await assertSucceeds(updateDoc(lia, { hp: 12 }));
  await assertFails(updateDoc(lia, { reviewed: true }));
  await assertFails(updateDoc(lia, { hp: 99 }));
  await assertFails(updateDoc(doc(as('kael'), 'sheets', ROOM, 'players', 'lia'), { hp: 1 }));
});

test('mestre ajusta vida, condições e aprovação, mas não reescreve a ficha', async () => {
  const sheet = doc(as('mestre'), 'sheets', ROOM, 'players', 'lia');
  await assertSucceeds(getDoc(sheet));
  await assertSucceeds(updateDoc(sheet, { hp: 5, conditions: [{ name: 'Envenenado', rounds: 2 }], status: ['Envenenado'] }));
  await assertSucceeds(updateDoc(sheet, { reviewed: true }));
  await assertSucceeds(updateDoc(sheet, { tempHp: 7 }), 'escudo (vida temporária)');
  await assertFails(updateDoc(sheet, { tempHp: -3 }));
  await assertFails(updateDoc(sheet, { name: 'Outro nome' }));
});

test('escudo (vida temporária): inteiro de 0 a 999, conferido só quando muda', async () => {
  const lia = doc(as('lia'), 'sheets', ROOM, 'players', 'lia');
  await assertSucceeds(updateDoc(lia, { hp: 8, tempHp: 4 }), 'o escudo absorve no próprio jogador');
  await assertFails(updateDoc(lia, { tempHp: 5000 }));
  await assertFails(updateDoc(lia, { tempHp: 'muito' }));

  // Ficha antiga com escudo estranho não trava o mestre
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'sheets', ROOM, 'players', 'lia'), { tempHp: -7 }));
  const mestre = doc(as('mestre'), 'sheets', ROOM, 'players', 'lia');
  await assertSucceeds(updateDoc(mestre, { hp: 3 }), 'mestre mexe na vida mesmo assim');
  await assertSucceeds(updateDoc(mestre, { tempHp: 0 }), 'e conserta o escudo');
  await assertFails(updateDoc(mestre, { tempHp: 1.5 }));
});

test('personagens, bestiário, mapas e notas são só do dono', async () => {
  await assertSucceeds(setDoc(doc(as('lia'), 'users', 'lia', 'characters', 'c1'), { name: 'Lia' }));
  await assertFails(getDoc(doc(as('kael'), 'users', 'lia', 'characters', 'c1')));
  await assertSucceeds(setDoc(doc(as('mestre'), 'users', 'mestre', 'notes', ROOM), { text: 'segredo' }));
  await assertFails(getDoc(doc(as('lia'), 'users', 'mestre', 'notes', ROOM)));
  await assertFails(setDoc(doc(as('mestre'), 'users', 'mestre', 'maps', 'm1'), { url: 'javascript:alert(1)' }));
});
