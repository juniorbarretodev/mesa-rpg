// Vida e condições têm uma fonte só:
//   - jogador  -> ficha no Firestore (sheets/{sala}/players/{uid})
//   - NPC      -> card salvo no Realtime Database (rooms/{sala}/npcs/{id})
// A peça no tabuleiro é só um espelho. Quem altera a vida escreve na fonte;
// o painel do mestre escuta as fontes e atualiza as peças (ver master.js).

import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, update } from 'firebase/database';
import { db, rtdb } from './firebase.js';
import { RoomSystem } from './room.js';

// tempHp = escudo (vida temporária), absorve o dano antes da vida
const VITAL_FIELDS = ['hp', 'hpMax', 'tempHp', 'status', 'name'];

function pick(fields, keys) {
  return Object.fromEntries(Object.entries(fields).filter(([k, v]) => keys.includes(k) && v !== undefined));
}

export const Vitals = {
  sheetRef(playerId) {
    return doc(db, 'sheets', RoomSystem.currentRoomCode, 'players', playerId);
  },

  npcRef(npcId) {
    return ref(rtdb, `rooms/${RoomSystem.currentRoomCode}/npcs/${npcId}`);
  },

  async readSheet(playerId) {
    const snap = await getDoc(this.sheetRef(playerId));
    return snap.exists() ? snap.data() : null;
  },

  async updatePlayer(playerId, fields) {
    const data = pick(fields, ['hp', 'hpMax', 'tempHp', 'status']);
    if (Object.keys(data).length) await updateDoc(this.sheetRef(playerId), data);
  },

  async updateNpc(npcId, fields) {
    const data = pick(fields, VITAL_FIELDS);
    if (Object.keys(data).length) await update(this.npcRef(npcId), data);
  },

  // De onde vem a vida desta peça?
  sourceOf(token) {
    if (token?.type === 'player' && token.ownerId) return { kind: 'player', id: token.ownerId };
    if (token?.npcCardId) return { kind: 'npc', id: token.npcCardId };
    return { kind: 'token', id: token?.id };
  },

  // Grava vida/nome na fonte da peça. Retorna false quando a peça não tem
  // fonte (objetos e peças avulsas): aí quem chamou atualiza a própria peça.
  async writeForToken(token, fields) {
    const source = this.sourceOf(token);
    if (source.kind === 'player') {
      await this.updatePlayer(source.id, fields);
      return true;
    }
    if (source.kind === 'npc') {
      await this.updateNpc(source.id, fields);
      return true;
    }
    return false;
  }
};
