import { ref, push, onValue, off } from "firebase/database";
import { SoundManager } from './sounds.js';
import { rtdb } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';

export const BATTLE_PHASES = {
  IDLE: 'idle',
  ABILITY_DETECTED: 'ability_detected',
  AWAITING_TARGET: 'awaiting_target',
  AWAITING_ROLL: 'awaiting_roll',
  ROLLING: 'rolling',
  AWAITING_MASTER: 'awaiting_master',
  RESOLVED: 'resolved',
  CANCELLED: 'cancelled'
};

export const ChatSystem = {
  listeners: [],
  currentPhase: BATTLE_PHASES.IDLE,
  pendingAction: null,

  // extra: campos a mais da mensagem (ex.: { sound } de uma magia, que todos ouvem)
  async sendMessage(text, type = 'normal', extra = null) {
    const code = RoomSystem.currentRoomCode;
    const user = AuthSystem.currentUser;

    if (!code) {
      console.error("Erro no Chat: Código da sala não definido.");
      return;
    }

    if (!user) {
      console.error("Erro no Chat: Usuário não autenticado.");
      return;
    }
    
    const message = {
      senderId: user.uid,
      senderNick: AuthSystem.currentNick || user.displayName || "Jogador",
      text: text,
      type: type,
      timestamp: Date.now(),
      ...(extra || {})
    };

    try {
      await push(ref(rtdb, `rooms/${code}/chat`), message);
      console.log("Mensagem enviada com sucesso para a sala", code);
    } catch (dbError) {
      console.error("Erro de conexão ao banco de dados (Chat):", dbError.message);
      alert("Erro ao enviar mensagem. Verifique sua conexão.");
    }
  },

  async sendAction(text) {
    await this.sendMessage(text, 'action');
  },

  async sendRoll(dice, results, total, context) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const user = AuthSystem.currentUser;
    
    const rollData = {
      rolledById: user?.uid,
      rolledBy: AuthSystem.currentNick,
      dice: dice,
      results: results,
      total: total,
      context: context,
      timestamp: Date.now()
    };

    await push(ref(rtdb, `rooms/${code}/dice`), rollData);
    await this.sendMessage(`${AuthSystem.currentNick} rolou ${dice}: ${total} (${results.join(', ')})`, 'roll');
  },

  subscribeToChat(code, callback) {
    const chatRef = ref(rtdb, `rooms/${code}/chat`);
    let seen = null; // ids já vistos; a primeira leitura (histórico) não toca nada
    const listener = onValue(chatRef, (snap) => {
      const messages = [];
      snap.forEach((child) => {
        messages.push({ id: child.key, ...child.val() });
      });
      messages.sort((a, b) => a.timestamp - b.timestamp);
      if (seen) {
        const me = AuthSystem.currentUser?.uid;
        messages
          .filter(m => !seen.has(m.id) && m.sound && m.senderId !== me)
          .forEach(m => SoundManager.play(String(m.sound)));
      }
      seen = new Set(messages.map(m => m.id));
      callback(messages);
    });
    this.listeners.push({ ref: chatRef, listener });
    return listener;
  },

  subscribeToDice(code, callback) {
    const diceRef = ref(rtdb, `rooms/${code}/dice`);
    const listener = onValue(diceRef, (snap) => {
      const rolls = [];
      snap.forEach((child) => {
        rolls.push({ id: child.key, ...child.val() });
      });
      rolls.sort((a, b) => a.timestamp - b.timestamp);
      callback(rolls);
    });
    this.listeners.push({ ref: diceRef, listener });
    return listener;
  },

  unsubscribe() {
    this.listeners.forEach(({ ref: chatRef, listener }) => {
      off(chatRef, 'value', listener);
    });
    this.listeners = [];
  },

  parseBattleAction(text, playerAbilities) {
    const normalizedText = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    for (const ability of playerAbilities) {
      // Sem palavras-chave cadastradas, o próprio nome da habilidade vale
      const keywords = ability.keyWords?.length ? ability.keyWords : [ability.name];
      const match = keywords.filter(Boolean).some(keyword =>
        normalizedText.includes(String(keyword).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
      );
      
      if (match) {
        this.currentPhase = BATTLE_PHASES.ABILITY_DETECTED;
        this.pendingAction = {
          ability: ability,
          text: text
        };
        return {
          detected: true,
          ability: ability,
          phase: BATTLE_PHASES.AWAITING_TARGET
        };
      }
    }
    
    return { detected: false };
  },

  setPhase(phase) {
    this.currentPhase = phase;
  },

  clearPendingAction() {
    this.pendingAction = null;
    this.currentPhase = BATTLE_PHASES.IDLE;
  }
};
