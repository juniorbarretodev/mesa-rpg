// Ações de combate: o jogador usa um ataque ou magia (pelo chat, pela ficha ou
// pela bandeja), escolhe o alvo, rola o dano e o mestre aplica na hora.
//
// Antes do dano vêm as regras de acerto do D&D 5e (rules5e.js):
//   - ataque com arma ou magia de ataque: o jogador rola d20 + acerto e o
//     mestre compara com a CA do alvo (20 natural é crítico, 1 natural erra);
//   - magia de teste de resistência: o mestre rola o teste do alvo contra a
//     CD de quem lançou (passou: metade ou nada);
//   - depois, resistência, imunidade ou vulnerabilidade ao tipo de dano.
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
import { modifier } from './character.js';
import {
  RESOLVE, SAVE_SHORT, DAMAGE_TYPES, resolutionOf, critNotation, resolveAttack, resolveSave,
  applyDefenses, damageAfterSave, normalizeDefenses
} from './rules5e.js';
import { pickTarget } from './target-picker.js';

const normalize = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ACTION_MAX_AGE = 60_000; // pedido mais velho que isso (mestre estava fora) é descartado
const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);
// "dano cortante", mas "dano de fogo"
const ADJECTIVE_TYPES = ['cortante', 'eletrico', 'necrotico', 'perfurante', 'psiquico', 'radiante', 'trovejante'];
const typeLabel = (t) => (DAMAGE_TYPES[t] ? ` ${ADJECTIVE_TYPES.includes(t) ? '' : 'de '}${DAMAGE_TYPES[t].toLowerCase()}` : '');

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

    const sheet = await Vitals.readSheet(me);
    if (ability.manaCost) {
      const mana = sheet?.resources?.mana ?? 0;
      if (mana < ability.manaCost) {
        SoundManager.playError();
        DiceTray.show(null, `Mana insuficiente (${mana}/${ability.manaCost}).`);
        return null;
      }
      await updateDoc(doc(db, 'sheets', RoomSystem.currentRoomCode, 'players', me), { 'resources.mana': mana - ability.manaCost });
    }

    // Em si mesmo (ou no próprio token) não tem jogada de acerto nem teste
    const onSelf = target === 'self' || (target && target.type === 'player' && target.ownerId === me);
    const res = onSelf ? { kind: RESOLVE.AUTO, damageType: '' } : resolutionOf(sheet, ability, { heal });

    // 1) Jogada de ataque: d20 + acerto (a vantagem da bandeja vale aqui)
    let hitRoll = null;
    if (res.kind === RESOLVE.ATTACK && dice) {
      hitRoll = DiceSystem.roll(`1d20${res.bonus ? signed(res.bonus) : ''}`, { mode });
      await DiceLog.publish(hitRoll, `${ability.name} · acerto`);
    }
    const crit = !!hitRoll?.isCritical;
    const fumble = !!hitRoll?.isFumble;

    // 2) Dano (crítico rola os dados em dobro; 1 natural nem rola)
    const rollResult = dice && !fumble
      ? DiceSystem.roll(crit ? critNotation(dice) : dice, { mode: hitRoll ? 'normal' : mode })
      : null;
    const sound = SoundManager.soundForAbility(ability);
    SoundManager.play(sound);
    if (rollResult) await DiceLog.publish(rollResult, crit ? `${ability.name} · crítico` : ability.name);

    const myName = DiceLog.character || AuthSystem.currentNick || 'Jogador';
    const targetName = target === 'self' ? 'si mesmo' : target?.name;
    const parts = [`${heal ? '✨' : '⚔️'} **${myName}** usou **${ability.name}**${targetName ? ` ${heal ? 'em' : 'contra'} **${targetName}**` : ''}!`];
    if (hitRoll) parts.push(`🎯 acerto ${describeRoll(hitRoll)}${fumble ? ' — errou' : ''}`);
    if (rollResult) parts.push(`🎲 ${heal ? 'cura' : 'dano'}${typeLabel(res.damageType)} ${describeRoll(rollResult)}`);
    if (res.kind === RESOLVE.SAVE && targetName) {
      parts.push(`🛡️ teste de ${SAVE_SHORT[res.save]} contra CD ${res.dc}${res.onSave === 'none' ? '' : ' (passou: metade)'}`);
    }
    await ChatSystem.sendMessage(parts.join(' '), 'battle', { sound });

    const amount = rollResult?.total || 0;
    if (target && amount > 0) {
      if (onSelf) await this._applyToSelf(amount, heal, myName);
      else await this._requestAction({ target, amount, heal, ability, myName, res, hitRoll });
    }
    // O visor mostra o dano; se errou feio, mostra o d20
    return { rollResult: rollResult || hitRoll, hitRoll };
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

  async _requestAction({ target, amount, heal, ability, myName, res = {}, hitRoll = null }) {
    const action = {
      by: AuthSystem.currentUser.uid,
      byName: String(myName).slice(0, 60),
      ability: String(ability.name).slice(0, 60),
      targetId: target.id,
      kind: heal ? 'heal' : 'damage',
      amount: Math.min(999, Math.max(0, Math.trunc(amount))),
      ts: Date.now()
    };
    if (res.damageType) action.damageType = res.damageType;
    if (!heal && res.kind === RESOLVE.ATTACK && hitRoll) {
      action.attack = { total: hitRoll.total, natural: hitRoll.natural ?? 0 };
    }
    if (!heal && res.kind === RESOLVE.SAVE) {
      action.save = { ability: res.save, dc: res.dc, onSave: res.onSave };
    }
    await push(ref(rtdb, `rooms/${RoomSystem.currentRoomCode}/actions`), action);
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

  // Defesas do alvo: CA, modificador de cada teste e tipos de dano.
  // Jogador: a ficha (CA e atributos). NPC: o card (janela "Defesas"). Peça solta: o token.
  async _defensesOf(token, source) {
    if (source.kind === 'player') {
      const sheet = await Vitals.readSheet(source.id);
      const attrs = sheet?.attributes || {};
      return {
        ...normalizeDefenses({ ac: sheet?.ac }),
        saveModOf: (key) => modifier(attrs[key])
      };
    }
    const card = source.kind === 'npc' ? window.MasterSystem?.npcCards?.[source.id] : null;
    const d = normalizeDefenses(card || token);
    return { ...d, saveModOf: () => d.saveMod };
  },

  // Antes do dano: acertou? passou no teste? resiste ao tipo?
  // Devolve { amount, notes: [...], missed: texto | null }
  async _resolveDamage(action, token, source) {
    const def = await this._defensesOf(token, source);
    const notes = [];
    let amount = action.amount;

    if (action.attack) {
      const ac = def.ac ?? 10;
      const { hit, crit, fumble } = resolveAttack({ natural: action.attack.natural, total: action.attack.total, ac: def.ac });
      const vs = `${action.attack.total} contra CA ${ac}${def.ac == null ? ', padrão' : ''}`;
      if (!hit) return { missed: fumble ? '1 natural' : vs, amount: 0, notes };
      notes.push(crit ? 'crítico!' : `acerto ${vs}`);
    }

    if (action.save) {
      const save = SAVE_SHORT[action.save.ability] ? action.save.ability : 'des';
      const roll = DiceSystem.roll(`1d20${signed(def.saveModOf(save) || 0)}`);
      const { success } = resolveSave({ total: roll.total, dc: action.save.dc });
      amount = damageAfterSave(amount, { success, onSave: action.save.onSave });
      notes.push(`teste de ${SAVE_SHORT[save]} ${roll.total} contra CD ${action.save.dc}: ${success ? (action.save.onSave === 'none' ? 'passou, escapou' : 'passou, metade') : 'falhou'}`);
    }

    const defended = applyDefenses(amount, action.damageType, def);
    if (defended.note) notes.push(defended.note === 'imune' ? `imune a ${DAMAGE_TYPES[action.damageType].toLowerCase()}` : defended.note);
    return { amount: defended.amount, notes, missed: null };
  },

  // Dano ou cura numa peça do tabuleiro, gravado na fonte da vida dela
  async applyAction(action) {
    const { targetId, kind } = action;
    const token = MapSystem.tokens?.[targetId];
    if (!token) return;
    const heal = kind === 'heal';
    const source = Vitals.sourceOf(token);

    let amount = action.amount;
    let detail = '';
    if (!heal) {
      const outcome = await this._resolveDamage(action, token, source);
      if (outcome.missed) {
        await ChatSystem.sendMessage(`🛡️ **${action.byName}** errou **${token.name}** (${outcome.missed}).`, 'system', { sound: 'combate/bloqueio' });
        return;
      }
      amount = outcome.amount;
      detail = outcome.notes.length ? ` (${outcome.notes.join(' · ')})` : '';
      if (amount <= 0) {
        await ChatSystem.sendMessage(`🛡️ **${token.name}** não sofreu dano${detail}.`, 'system', { sound: 'combate/bloqueio' });
        return;
      }
    }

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
    // Cura mostra o que voltou de fato; dano mostra o que acertou (36 num esqueleto de 20)
    const diff = heal ? after - before : amount;
    const isPlayer = token.type === 'player';
    const numbers = isPlayer ? ` (${after}/${max})` : '';
    const dmg = `**${diff}** de dano${typeLabel(action.damageType)}${detail}`;

    if (heal) {
      await ChatSystem.sendMessage(`💚 **${token.name}** recuperou ${diff} de vida${numbers}.`, 'system');
    } else if (after <= 0 && before > 0) {
      if (isPlayer) {
        await ChatSystem.sendMessage(`🩸 **${token.name}** sofreu ${dmg} e caiu inconsciente!`, 'system', { sound: 'morte/heroi' });
      } else {
        await ChatSystem.sendMessage(`💀 **${token.name}** sofreu ${dmg} e foi derrotado!`, 'system', { sound: token.type === 'enemy' ? 'morte/inimigo' : 'morte/monstro' });
        await this.handleTokenDeath(token.id);
      }
    } else {
      await ChatSystem.sendMessage(`💥 **${token.name}** sofreu ${dmg}${numbers || ` (${woundState(after, max)})`}.`, 'system');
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
