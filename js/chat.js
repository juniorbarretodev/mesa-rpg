import { ref, push, onValue, query, orderByChild, limitToLast } from "firebase/database";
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

// Mensagens que o chat carrega (a tela mostra as 50 últimas)
export const CHAT_LIMIT = 100;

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

  // Só as últimas CHAT_LIMIT mensagens: numa campanha longa o chat cresce
  // sem parar, e baixar tudo a cada entrada deixava a mesa lenta.
  subscribeToChat(code, callback) {
    const chatQuery = query(ref(rtdb, `rooms/${code}/chat`), orderByChild('timestamp'), limitToLast(CHAT_LIMIT));
    let seen = null; // ids já vistos; a primeira leitura (histórico) não toca nada
    const stop = onValue(chatQuery, (snap) => {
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
    this.listeners.push(stop);
    return stop;
  },

  // onValue devolve a função que para de ouvir; antes era usado off() com
  // essa função no lugar do callback, e a assinatura nunca era desfeita.
  unsubscribe() {
    this.listeners.forEach(stop => stop());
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
