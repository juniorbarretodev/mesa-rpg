// Testes das regras do Realtime Database no emulador oficial do Firebase.
// Rode com: npm run test:regras
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, get, set, update, push } from 'firebase/database';

const ROOM = 'DRAGO';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-mesa-rpg',
    database: { rules: readFileSync(new URL('../../firebase/database.rules.json', import.meta.url), 'utf8') }
  });
});
after(() => env?.cleanup());

beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await set(ref(ctx.database(), `rooms/${ROOM}`), {
      masterId: 'mestre',
      presence: { mestre: { online: true }, lia: { online: true } },
      initiativePhase: { active: true, rolls: { lia: { id: 'lia', roll: null } } }
    });
  });
});

const as = (uid) => env.authenticatedContext(uid).database();
const path = (p) => `rooms/${ROOM}/${p}`;

test('jogador novo entra: lê a sala, marca presença, conversa e rola dados', async () => {
  const db = as('kael');
  await assertSucceeds(get(ref(db, `rooms/${ROOM}`)));
  await assertSucceeds(set(ref(db, path('presence/kael')), { online: true, nick: 'Kael' }));
  await assertSucceeds(push(ref(db, path('chat')), { senderId: 'kael', text: 'Olá!', timestamp: Date.now() }));
  await assertSucceeds(push(ref(db, path('dice')), { rolledById: 'kael', timestamp: Date.now(), total: 12 }));
});

test('jogador rola a própria iniciativa', async () => {
  await assertSucceeds(update(ref(as('lia'), path('initiativePhase')), { 'rolls/lia/roll': 14, 'rolls/lia/total': 16 }));
  await assertSucceeds(set(ref(as('lia'), path('playerInitMods/lia')), { mod: 2 }));
});

test('ninguém fala nem rola em nome de outro, nem marca presença alheia', async () => {
  await assertFails(push(ref(as('lia'), path('chat')), { senderId: 'mestre', text: 'eu sou o mestre', timestamp: 1 }));
  await assertFails(push(ref(as('lia'), path('dice')), { rolledById: 'kael', timestamp: 1 }));
  await assertFails(set(ref(as('lia'), path('presence/kael')), { online: false }));
});

test('só o mestre mexe no mapa, NPCs, cena, música e rola em segredo', async () => {
  for (const p of ['map/imageUrl', 'npcs/n1', 'conditionsRound']) {
    await assertFails(set(ref(as('lia'), path(p)), p === 'conditionsRound' ? 2 : 'x'));
  }
  await assertFails(set(ref(as('lia'), path('scene')), { title: 'Fake' }));
  await assertFails(set(ref(as('lia'), path('music')), { mode: 'off', startedAt: 1 }));
  await assertFails(push(ref(as('lia'), path('dice')), { rolledById: 'lia', timestamp: 1, secret: true }));
  await assertFails(get(ref(as('lia'), `masterRolls/${ROOM}`)));

  const m = as('mestre');
  await assertSucceeds(set(ref(m, path('map/imageUrl')), '/img/maps/taverna.png'));
  await assertSucceeds(set(ref(m, path('scene')), { title: 'A taverna', text: 'Cheiro de cerveja' }));
  await assertSucceeds(set(ref(m, path('music')), { mode: 'auto', track: 'taverna', battle: true, startedAt: Date.now() }));
  await assertSucceeds(push(ref(m, path('dice')), { rolledById: 'mestre', timestamp: 1, secret: true }));
  await assertSucceeds(set(ref(m, `masterRolls/${ROOM}/r1`), { total: 17 }));
});

test('música e cena recusam dados malformados', async () => {
  const m = as('mestre');
  await assertFails(set(ref(m, path('music')), { mode: 'rock', startedAt: 1 }));
  await assertFails(set(ref(m, path('music')), { mode: 'auto' }));
  await assertFails(set(ref(m, path('scene')), { title: 'x'.repeat(81) }));
});
