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
      battleState: { active: true, phase: 'initiative', rollTurn: 'lia', rollQueue: ['lia'], entries: { lia: { id: 'lia', name: 'Lia', type: 'player', mod: 2 } } }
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

test('jogador rola a própria iniciativa e passa a vez; quem não está na mesa não mexe', async () => {
  await assertSucceeds(update(ref(as('lia'), path('battleState')), { 'entries/lia/roll': 14, 'entries/lia/total': 16, rollTurn: null }));
  await assertFails(update(ref(as('intruso'), path('battleState')), { phase: 'turns' }));
});

test('pedido de dano: jogador cria em seu nome, só o mestre apaga', async () => {
  const pedido = { by: 'lia', targetId: 'token_1', kind: 'damage', amount: 36, ts: Date.now(), ability: 'Bola de Fogo' };
  await assertSucceeds(set(ref(as('lia'), path('actions/a1')), pedido));
  await assertFails(set(ref(as('lia'), path('actions/a1')), null), 'jogador não apaga nem edita');
  await assertFails(set(ref(as('lia'), path('actions/a2')), { ...pedido, by: 'mestre' }), 'em nome de outro');
  await assertFails(set(ref(as('lia'), path('actions/a3')), { ...pedido, amount: 5000 }), 'dano absurdo');
  await assertFails(set(ref(as('lia'), path('actions/a4')), { ...pedido, kind: 'matar' }));
  await assertFails(set(ref(as('kael'), path('actions/a5')), { ...pedido, by: 'kael' }), 'fora da mesa');
  await assertSucceeds(set(ref(as('mestre'), path('actions/a1')), null));
});

test('pedido de dano com jogada de ataque ou teste de resistência', async () => {
  const base = { by: 'lia', targetId: 'token_1', kind: 'damage', amount: 9, ts: Date.now(), damageType: 'fogo' };
  await assertSucceeds(set(ref(as('lia'), path('actions/b1')), { ...base, attack: { total: 17, natural: 12 } }));
  await assertSucceeds(set(ref(as('lia'), path('actions/b2')), { ...base, save: { ability: 'des', dc: 15, onSave: 'half' } }));
  await assertFails(set(ref(as('lia'), path('actions/b3')), { ...base, attack: { total: 17, natural: 25 } }), 'd20 não passa de 20');
  await assertFails(set(ref(as('lia'), path('actions/b4')), { ...base, save: { ability: 'sorte', dc: 15, onSave: 'half' } }));
  await assertFails(set(ref(as('lia'), path('actions/b5')), { ...base, save: { ability: 'des', dc: 15, onSave: 'dobro' } }));
  await assertFails(set(ref(as('lia'), path('actions/b6')), { ...base, damageType: 'x'.repeat(30) }));
});

test('jogador move só a própria peça, e só a posição', async () => {
  await env.withSecurityRulesDisabled((ctx) => set(ref(ctx.database(), path('map/tokens')), {
    t_lia: { name: 'Lia', type: 'player', ownerId: 'lia', x: 10, y: 10, hp: 10, hpMax: 18 },
    t_orc: { name: 'Orc', type: 'enemy', x: 50, y: 50, hp: 15, hpMax: 15 }
  }));
  await assertSucceeds(update(ref(as('lia'), path('map/tokens/t_lia')), { x: 120, y: 80 }));
  await assertFails(update(ref(as('lia'), path('map/tokens/t_lia')), { hp: 18 }), 'vida da peça só o mestre');
  await assertFails(update(ref(as('lia'), path('map/tokens/t_orc')), { x: 0, y: 0 }), 'peça dos outros não');
  await assertFails(update(ref(as('lia'), path('map/tokens/t_lia')), { x: 'longe' }));
  await assertFails(set(ref(as('lia'), path('map/tokens/t_lia')), null), 'não apaga a peça');
  await assertSucceeds(update(ref(as('mestre'), path('map/tokens/t_orc')), { x: 5, hp: 3 }));
});

test('teste de resistência: só o mestre pede, só o alvo responde, uma vez', async () => {
  const pedido = { targetUid: 'lia', byName: 'Dragão', ability: 'Sopro de Fogo', save: 'des', dc: 15, ts: Date.now() };
  await assertFails(set(ref(as('lia'), path('saveRequests/s1')), pedido), 'jogador não pede teste');
  await assertSucceeds(set(ref(as('mestre'), path('saveRequests/s1')), pedido));
  await assertFails(set(ref(as('kael'), path('saveRequests/s1/result')), { total: 20, natural: 20 }), 'outro jogador não responde');
  await assertFails(set(ref(as('lia'), path('saveRequests/s1/result')), { total: 18, natural: 25 }), 'd20 não passa de 20');
  await assertFails(set(ref(as('lia'), path('saveRequests/s1/dc')), 1), 'alvo não mexe na CD');
  await assertSucceeds(set(ref(as('lia'), path('saveRequests/s1/result')), { total: 18, natural: 16 }));
  await assertFails(set(ref(as('lia'), path('saveRequests/s1/result')), { total: 20, natural: 18 }), 'não troca o resultado');
  await assertSucceeds(set(ref(as('mestre'), path('saveRequests/s1')), null));
});

test('chat: tipos conhecidos; aviso de "sistema" só o mestre manda', async () => {
  const msg = (extra) => ({ senderId: 'lia', senderNick: 'Lia', text: 'oi', timestamp: Date.now(), ...extra });
  for (const type of ['normal', 'roll', 'action', 'battle', 'initiative']) {
    await assertSucceeds(push(ref(as('lia'), path('chat')), msg({ type })));
  }
  await assertSucceeds(push(ref(as('lia'), path('chat')), msg({ type: 'battle', sound: 'combate/corte' })));
  await assertFails(push(ref(as('lia'), path('chat')), msg({ type: 'system' })));          // fingir ser o mestre
  await assertFails(push(ref(as('lia'), path('chat')), msg({ type: 'qualquer' })));
  await assertFails(push(ref(as('lia'), path('chat')), msg({ sound: '../../x.mp3' })));
  await assertFails(push(ref(as('lia'), path('chat')), msg({ senderNick: 'x'.repeat(61) })));
  await assertFails(push(ref(as('lia'), path('chat')), msg({ timestamp: 'ontem' })));
  await assertFails(push(ref(as('lia'), path('chat')), msg({ extra: 'campo a mais' })));
  await assertSucceeds(push(ref(as('mestre'), path('chat')), { senderId: 'mestre', senderNick: 'Mestre', text: '⚔️ Combate!', type: 'system', timestamp: Date.now(), sound: 'status/escudo' }));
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
