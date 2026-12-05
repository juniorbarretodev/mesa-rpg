// Combate em duas fases, como numa mesa de verdade:
//
//   1. Chamada de iniciativa: os NPCs rolam sozinhos e os jogadores rolam
//      UM DE CADA VEZ, em ordem alfabética (rollTurn diz quem é a vez).
//   2. Turnos: o mestre encerra a chamada, a ordem sai do maior total para
//      o menor e cada um joga na sua vez; "Fim do turno" passa para o próximo.
//
// Funções puras: recebem o estado e devolvem um estado novo (o mesmo objeto
// que fica em rooms/{sala}/battleState no Realtime Database).

export const PHASES = { INITIATIVE: 'initiative', TURNS: 'turns' };

export const d20 = (rng = Math.random) => Math.floor(rng() * 20) + 1;

const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR', { sensitivity: 'base' });
const rolled = (e) => e && Number.isFinite(e.total);
const clone = (state) => JSON.parse(JSON.stringify(state));

function entry({ id, name, type, mod = 0, avatarUrl = '' }) {
  return { id, name: String(name || '?').slice(0, 60), type, mod: Math.trunc(Number(mod)) || 0, avatarUrl: avatarUrl || '' };
}

function withRoll(e, roll, by) {
  const out = { ...e, roll, total: roll + (e.mod || 0) };
  if (by) out.by = by;
  return out;
}

// Ordem de combate: maior total primeiro; empate: maior modificador,
// depois jogador antes de NPC, depois nome.
export function sortByInitiative(list) {
  return [...list].sort((a, b) =>
    (b.total ?? -99) - (a.total ?? -99) ||
    (b.mod || 0) - (a.mod || 0) ||
    (a.type === 'player' ? -1 : 0) - (b.type === 'player' ? -1 : 0) ||
    byName(a, b));
}

// Abre a chamada de iniciativa
export function createCombat({ players = [], npcs = [], rng = Math.random, now = Date.now() } = {}) {
  const entries = {};
  for (const n of npcs) entries[n.id] = withRoll(entry({ ...n, type: 'npc' }), d20(rng), 'auto');
  const queue = [...players].sort(byName).map(p => p.id);
  for (const p of players) entries[p.id] = entry({ ...p, type: 'player' });
  return {
    active: true,
    phase: PHASES.INITIATIVE,
    round: 0,
    turn: null,
    rollQueue: queue,
    rollTurn: queue[0] || null,
    order: [],
    entries,
    startedAt: now
  };
}

// Próximo jogador da fila que ainda não rolou
export function nextRoller(state) {
  return (state.rollQueue || []).find(id => state.entries?.[id] && !rolled(state.entries[id])) || null;
}

// Pode rolar agora? Jogador: só na própria vez. Mestre: por qualquer um que falte.
export function canRoll(state, id, { isMaster = false } = {}) {
  if (!state?.active || state.phase !== PHASES.INITIATIVE) return false;
  const e = state.entries?.[id];
  if (!e || rolled(e)) return false;
  return isMaster || state.rollTurn === id;
}

// Registra a rolagem e passa a vez de rolar para o próximo da fila.
// Devolve null se não pode (fora da vez, já rolou, fase errada).
export function recordRoll(state, id, roll, { isMaster = false, by } = {}) {
  if (!canRoll(state, id, { isMaster })) return null;
  const r = Math.trunc(Number(roll));
  if (!(r >= 1 && r <= 20)) return null;
  const next = clone(state);
  next.entries[id] = withRoll(next.entries[id], r, by);
  next.rollTurn = nextRoller(next);
  return next;
}

// O mestre encerra a chamada: quem não rolou recebe uma rolagem automática
// e começam os turnos, já na ordem.
export function beginTurns(state, { rng = Math.random } = {}) {
  if (!state?.active || state.phase !== PHASES.INITIATIVE) return null;
  const next = clone(state);
  for (const id of Object.keys(next.entries || {})) {
    if (!rolled(next.entries[id])) next.entries[id] = withRoll(next.entries[id], d20(rng), 'auto');
  }
  const order = sortByInitiative(Object.values(next.entries)).map(e => e.id);
  if (!order.length) return null;
  return { ...next, phase: PHASES.TURNS, round: 1, order, turn: order[0], rollTurn: null };
}

export function canEndTurn(state, uid, { isMaster = false } = {}) {
  if (!state?.active || state.phase !== PHASES.TURNS || !state.turn) return false;
  return isMaster || state.turn === uid;
}

// Passa a vez; ao voltar ao primeiro da ordem começa uma rodada nova.
// expectedTurn evita passar duas vezes com cliques repetidos.
export function advanceTurn(state, { expectedTurn } = {}) {
  if (!state?.active || state.phase !== PHASES.TURNS) return null;
  if (expectedTurn && state.turn !== expectedTurn) return null;
  const order = state.order || [];
  if (!order.length) return null;
  const idx = order.indexOf(state.turn);
  const nextIdx = idx < 0 ? 0 : (idx + 1) % order.length;
  const round = (state.round || 1) + (idx >= 0 && nextIdx === 0 ? 1 : 0);
  return { ...clone(state), turn: order[nextIdx], round };
}

// Tira alguém do combate (NPC derrotado, jogador que saiu)
export function removeEntry(state, id) {
  if (!state?.entries?.[id]) return state;
  const next = clone(state);
  delete next.entries[id];
  next.rollQueue = (next.rollQueue || []).filter(x => x !== id);
  if (next.rollTurn === id) next.rollTurn = nextRoller(next);
  const order = next.order || [];
  const idx = order.indexOf(id);
  if (idx >= 0) {
    const rest = order.filter(x => x !== id);
    if (next.turn === id) {
      // A vez vai para quem vinha depois; se era o último, nova rodada
      if (!rest.length) next.turn = null;
      else if (idx >= rest.length) { next.turn = rest[0]; next.round = (next.round || 1) + 1; }
      else next.turn = rest[idx];
    }
    next.order = rest;
  }
  return next;
}

// Entra alguém no meio do combate (NPC novo no mapa): rola e ganha seu lugar
export function addEntry(state, participant, { rng = Math.random } = {}) {
  if (!state?.active || state.entries?.[participant.id]) return state;
  const next = clone(state);
  const isPlayer = participant.type === 'player';
  const e = entry({ ...participant, type: isPlayer ? 'player' : 'npc' });
  if (isPlayer && next.phase === PHASES.INITIATIVE) {
    next.entries[e.id] = e;
    next.rollQueue = [...(next.rollQueue || []), e.id];
    if (!next.rollTurn) next.rollTurn = e.id;
    return next;
  }
  next.entries[e.id] = withRoll(e, d20(rng), 'auto');
  if (next.phase === PHASES.TURNS) {
    next.order = sortByInitiative([...(next.order || []).map(id => next.entries[id]), next.entries[e.id]]).map(x => x.id);
  }
  return next;
}

// Lista para mostrar na tela, já na ordem certa para a fase.
// Chamada: quem já rolou (maior primeiro) e depois a fila de quem falta.
export function displayOrder(state) {
  if (!state?.entries) return [];
  const entries = state.entries;
  if (state.phase === PHASES.TURNS) return (state.order || []).map(id => entries[id]).filter(Boolean);
  const done = sortByInitiative(Object.values(entries).filter(rolled));
  const waiting = (state.rollQueue || []).map(id => entries[id]).filter(e => e && !rolled(e));
  return [...done, ...waiting];
}

export const isRolled = rolled;
