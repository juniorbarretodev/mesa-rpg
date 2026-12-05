// Ações de combate: o jogador usa um ataque ou magia (pelo chat, pela ficha ou
// pela bandeja), escolhe o alvo, rola o dano e o mestre aplica na hora.
//
// Por que passa pelo mestre? Só o mestre escreve no mapa e nos NPCs (regras do
// Realtime Database). O jogador deixa um pedido em rooms/{sala}/actions e o
// painel do mestre, que está sempre aberto, aplica o dano ou a cura e apaga o
// pedido. A iniciativa e os turnos ficam em combat.js.

import { ref, push, remove, onChildAdded } from 'firebase/database';
import { doc, updateDoc } from 'firebase/firestore';
import { rtdb, db } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';
import { MapSystem } from './map.js';
import { DiceSystem } from './dice.js';
import { SoundManager } from './sounds.js';
import { Vitals } from './vitals.js';
import { rollNotation } from './character.js';
import { DiceLog } from './dice-log.js';
import { DiceTray } from './dice-tray.js';
import { describeRoll } from './dice-core.js';
import { ChatSystem } from './chat.js';
import { CombatSystem } from './combat.js';
import { isHealing, targetCandidates, targetText, findTarget, hpAfter, woundState } from './targets.js';
import { pickTarget } from './target-picker.js';

const normalize = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ACTION_MAX_AGE = 60_000; // pedido mais velho que isso (mestre estava fora) é descartado

export const BattleSystem = {
  playerAbilities: {},
  _unsubActions: null,

  // Compatibilidade: quem perguntava "está em batalha?" continua funcionando
  get battleState() { return CombatSystem.state; },

  initialize() {
    if (RoomSystem.isMaster) this.watchActions();
  },

  // ---------- Jogador

  // "lanço bola de fogo no esqueleto" -> { detected, ability, dice }
  parsePlayerAction(message, playerId) {
    const abilities = this.playerAbilities[playerId] || [];
    const text = normalize(message);
    for (const ability of abilities) {
      const keywords = ability.keyWords || [ability.name];
      if (keywords.some(k => k && text.includes(normalize(k)))) {
        return { detected: true, ability, dice: rollNotation(ability.dice, ability.bonus), playerId };
      }
    }
    return { detected: false };
  },

  // Usa um ataque ou magia da ficha. text: o que foi escrito no chat (para
  // achar o alvo); sem alvo no texto, abre a janela "Em quem?".
  // Devolve { rollResult } ou null se não aconteceu.
  async useAbility({ ability, mode = 'normal', text = '' }) {
    const me = AuthSystem.currentUser?.uid;
    if (!ability || !me) return null;

    if (!CombatSystem.canAct(me)) {
      SoundManager.playError();
      DiceTray.show(null, `Espere sua vez: agora é ${CombatSystem.nameOf(CombatSystem.state.turn)}.`);
      return null;
    }

    const heal = isHealing(ability);
    const dice = rollNotation(ability.dice, ability.bonus);
    const candidates = targetCandidates(MapSystem.tokens, { heal });
    const typed = text ? targetText(text, ability.name) : '';
    let target = typed ? findTarget(typed, candidates) : null;

    // Sem alvo claro e com dano/cura para aplicar: pergunta
    if (!target && dice && (candidates.length || heal)) {
      const picked = await pickTarget({
        title: `${ability.name}: em quem?`,
        candidates,
        allowSelf: heal,
        note: typed ? `Não achei "${typed}" no mapa.` : ''
      });
      if (picked === undefined) return null; // cancelou
      target = picked;
    }

    if (ability.manaCost) {
      const sheet = await Vitals.readSheet(me);
      const mana = sheet?.resources?.mana ?? 0;
      if (mana < ability.manaCost) {
        SoundManager.playError();
        DiceTray.show(null, `Mana insuficiente (${mana}/${ability.manaCost}).`);
        return null;
      }
      await updateDoc(doc(db, 'sheets', RoomSystem.currentRoomCode, 'players', me), { 'resources.mana': mana - ability.manaCost });
    }

    // Habilidade sem dado (magia de efeito) não rola nada
    const rollResult = dice ? DiceSystem.roll(dice, { mode }) : null;
    const sound = SoundManager.soundForAbility(ability);
    SoundManager.play(sound);
    if (rollResult) await DiceLog.publish(rollResult, ability.name);

    const myName = DiceLog.character || AuthSystem.currentNick || 'Jogador';
    const targetName = target === 'self' ? 'si mesmo' : target?.name;
    await ChatSystem.sendMessage(
      `${heal ? '✨' : '⚔️'} **${myName}** usou **${ability.name}**${targetName ? ` ${heal ? 'em' : 'contra'} **${targetName}**` : ''}!${rollResult ? ` 🎲 ${describeRoll(rollResult)}` : ''}`,
      'battle', { sound });

    const amount = rollResult?.total || 0;
    if (target && amount > 0) {
      const ownToken = target !== 'self' && target.type === 'player' && target.ownerId === me;
      if (target === 'self' || ownToken) await this._applyToSelf(amount, heal, myName);
      else await this._requestAction({ target, amount, heal, ability, myName });
    }
    return { rollResult };
  },

  // A própria ficha o jogador altera sozinho (as regras não deixam passar da vida máxima)
  async _applyToSelf(amount, heal, myName) {
    const me = AuthSystem.currentUser.uid;
    const sheet = await Vitals.readSheet(me);
    if (!sheet) return;
    const after = hpAfter(sheet.hp, sheet.hpMax, amount, { heal });
    await Vitals.updatePlayer(me, { hp: after });
    const diff = Math.abs(after - (sheet.hp || 0));
    await ChatSystem.sendMessage(heal
      ? `💚 **${myName}** recuperou ${diff} de vida (${after}/${sheet.hpMax}).`
      : `🩸 **${myName}** sofreu ${diff} de dano (${after}/${sheet.hpMax}).`, 'system');
  },

  async _requestAction({ target, amount, heal, ability, myName }) {
    await push(ref(rtdb, `rooms/${RoomSystem.currentRoomCode}/actions`), {
      by: AuthSystem.currentUser.uid,
      byName: String(myName).slice(0, 60),
      ability: String(ability.name).slice(0, 60),
      targetId: target.id,
      kind: heal ? 'heal' : 'damage',
      amount: Math.min(999, Math.max(0, Math.trunc(amount))),
      ts: Date.now()
    });
  },

  // ---------- Mestre: aplica os pedidos dos jogadores

  watchActions() {
    const code = RoomSystem.currentRoomCode;
    if (!code || this._unsubActions) return;
    this._unsubActions = onChildAdded(ref(rtdb, `rooms/${code}/actions`), async (snap) => {
      const action = snap.val();
      await remove(snap.ref).catch(() => {});
      if (!action || Date.now() - (action.ts || 0) > ACTION_MAX_AGE) return;
      if (CombatSystem.inTurns && action.by !== CombatSystem.state.turn) {
        await ChatSystem.sendMessage(`⏳ **${action.byName}** agiu fora da vez: o dano não foi aplicado.`, 'system');
        return;
      }
      try {
        await this.applyAction(action);
      } catch (e) {
        console.error('Combate: não deu para aplicar a ação', e);
      }
    });
  },

  // Dano ou cura numa peça do tabuleiro, gravado na fonte da vida dela
  async applyAction({ targetId, kind, amount }) {
    const token = MapSystem.tokens?.[targetId];
    if (!token) return;
    const heal = kind === 'heal';
    const source = Vitals.sourceOf(token);
    let before, max;

    if (source.kind === 'player') {
      const sheet = await Vitals.readSheet(source.id);
      if (!sheet) return;
      [before, max] = [sheet.hp || 0, sheet.hpMax];
      await Vitals.updatePlayer(source.id, { hp: hpAfter(before, max, amount, { heal }) });
    } else if (source.kind === 'npc') {
      const card = window.MasterSystem?.npcCards?.[source.id];
      [before, max] = [card?.hp ?? token.hp ?? 0, card?.hpMax ?? token.hpMax];
      await Vitals.updateNpc(source.id, { hp: hpAfter(before, max, amount, { heal }) });
    } else {
      [before, max] = [token.hp ?? 0, token.hpMax];
      await MapSystem.updateToken(token.id, { hp: hpAfter(before, max, amount, { heal }) });
      SoundManager.play(heal ? 'magia/cura' : 'combate/impacto');
    }

    const after = hpAfter(before, max, amount, { heal });
    // Cura mostra o que voltou de fato; dano mostra o que foi rolado (36 num esqueleto de 20)
    const diff = heal ? after - before : amount;
    const isPlayer = token.type === 'player';
    const numbers = isPlayer ? ` (${after}/${max})` : '';

    if (heal) {
      await ChatSystem.sendMessage(`💚 **${token.name}** recuperou ${diff} de vida${numbers}.`, 'system');
    } else if (after <= 0 && before > 0) {
      if (isPlayer) {
        await ChatSystem.sendMessage(`🩸 **${token.name}** sofreu **${diff}** de dano e caiu inconsciente!`, 'system', { sound: 'morte/heroi' });
      } else {
        await ChatSystem.sendMessage(`💀 **${token.name}** sofreu **${diff}** de dano e foi derrotado!`, 'system', { sound: token.type === 'enemy' ? 'morte/inimigo' : 'morte/monstro' });
        await this.handleTokenDeath(token.id);
      }
    } else {
      await ChatSystem.sendMessage(`💥 **${token.name}** sofreu **${diff}** de dano${numbers || ` (${woundState(after, max)})`}.`, 'system');
    }
  },

  // Derrotado sai do combate e, um instante depois, do tabuleiro
  async handleTokenDeath(tokenId) {
    await CombatSystem.remove(tokenId);
    setTimeout(() => MapSystem.removeToken(tokenId), 2000);
  },

  cleanup() {
    this._unsubActions?.();
    this._unsubActions = null;
    this.playerAbilities = {};
  }
};

export default BattleSystem;
