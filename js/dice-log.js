// Registro público de rolagens da mesa.
//
//   rooms/{sala}/dice/{id}       -> todos veem: quem rolou, para quê, cada dado, total
//   masterRolls/{sala}/{id}      -> só o mestre lê: o resultado das rolagens secretas
//
// A rolagem secreta deixa no registro público só "o mestre rolou em segredo",
// com o mesmo id; o resultado fica fora de rooms/, que qualquer conta pode ler.

import { ref, push, set, onValue, query, orderByChild, limitToLast } from 'firebase/database';
import { rtdb } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';

const MAX_ENTRIES = 60;

function entryFrom(result, context) {
  return {
    notation: result.notation,
    mode: result.mode || 'normal',
    groups: (result.groups || []).map(g => ({ count: g.count, sides: g.sides, sign: g.sign, rolls: g.rolls, dropped: g.dropped || [] })),
    modifier: result.modifier || 0,
    total: result.total,
    natural: result.natural ?? null,
    crit: !!result.isCritical,
    fumble: !!result.isFumble,
    context: String(context || '').slice(0, 60)
  };
}

export const DiceLog = {
  character: '', // nome do personagem de quem rola (só jogador)
  // Publica uma rolagem (resultado de DiceSystem.roll / rollExpression)
  async publish(result, context = '', { secret = false } = {}) {
    const code = RoomSystem.currentRoomCode;
    const user = AuthSystem.currentUser;
    if (!code || !user || !result) return null;

    const who = { rolledById: user.uid, rolledBy: AuthSystem.currentNick || 'Jogador', timestamp: Date.now() };
    // Nome do personagem na mesa (o jogador), para o registro mostrar "Lia (junior)"
    if (this.character) who.character = String(this.character).slice(0, 40);
    const data = entryFrom(result, context);

    if (secret && RoomSystem.isMaster) {
      const publicRef = await push(ref(rtdb, `rooms/${code}/dice`), { ...who, secret: true });
      await set(ref(rtdb, `masterRolls/${code}/${publicRef.key}`), { ...who, ...data, secret: true });
      return publicRef.key;
    }
    const entryRef = await push(ref(rtdb, `rooms/${code}/dice`), { ...who, ...data });
    return entryRef.key;
  },

  // Chama callback(lista) com as últimas rolagens, da mais antiga para a mais nova.
  // Para o mestre, as secretas já vêm com o resultado.
  subscribe(callback) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return () => {};
    let publicRolls = {};
    let secretRolls = {};

    const emit = () => {
      const list = Object.entries(publicRolls)
        .map(([id, r]) => ({ id, ...r, ...(r.secret && secretRolls[id] ? secretRolls[id] : {}) }))
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(-MAX_ENTRIES);
      callback(list);
    };

    // Só as últimas rolagens: o registro cresce a sessão inteira
    const latest = (path) => query(ref(rtdb, path), orderByChild('timestamp'), limitToLast(MAX_ENTRIES));
    const offs = [onValue(latest(`rooms/${code}/dice`), (snap) => { publicRolls = snap.val() || {}; emit(); })];
    if (RoomSystem.isMaster) {
      offs.push(onValue(latest(`masterRolls/${code}`), (snap) => { secretRolls = snap.val() || {}; emit(); }));
    }
    return () => offs.forEach(off => off());
  }
};
