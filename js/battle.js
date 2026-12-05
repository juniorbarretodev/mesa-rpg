import { ref, set, update, onValue, off } from "firebase/database";
import { doc, updateDoc, collection, getDocs } from "firebase/firestore";
import { rtdb, db } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';
import { MapSystem } from './map.js';
import { DiceSystem } from './dice.js';
import { SoundManager } from './sounds.js';
import { Vitals } from './vitals.js';
import { modifier, rollNotation } from './character.js';
import { DiceLog } from './dice-log.js';
import { describeRoll } from './dice-core.js';
import { ChatSystem, BATTLE_PHASES } from './chat.js';
import { escapeHtml } from './utils.js';

export const BattleSystem = {
  battleState: null,
  listeners: [],
  initiativeListeners: [],
  playerAbilities: {}, // Mantido por compatibilidade
  participantsData: {}, // Cache completo das fichas (HP, recursos, etc)
  currentTurn: null,
  turnIndex: 0,
  initiative: [],
  pendingDamage: null,

  async initialize() {
    await this.subscribeToBattleState();
    await this.loadParticipantsData();
    this.subscribeToInitiativeOrder();
  },

  async loadParticipantsData() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const sheetsRef = collection(db, 'sheets', code, 'players');
    const snap = await getDocs(sheetsRef);

    snap.forEach(doc => {
      const sheet = { id: doc.id, ...doc.data() };
      this.participantsData[doc.id] = sheet;

      const abilities = [
        ...(sheet.attacks || []),
        ...(sheet.spells || [])
      ];
      this.playerAbilities[doc.id] = abilities;
    });
  },

  async subscribeToBattleState() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const battleRef = ref(rtdb, `rooms/${code}/battleState`);

    const listener = onValue(battleRef, (snap) => {
      const data = snap.val();
      this.battleState = data;
      this.onBattleStateChange(data);
    });

    this.listeners.push({ ref: battleRef, listener });
  },

  // Sons de batalha saem das mudanças de estado, para tocar em todas as
  // telas (mestre e jogadores) e não só em quem clicou.
  _battleSounds(prev, state) {
    const wasActive = Boolean(prev?.active);
    const isActive = Boolean(state?.active);
    if (!wasActive && isActive) {
      SoundManager.playBattleStart();
      if (state.turn === AuthSystem.currentUser?.uid) setTimeout(() => SoundManager.playYourTurn(), 1100);
      return;
    }
    if (wasActive && !isActive) return SoundManager.playVictory();
    if (!isActive) return;
    if ((state.round || 1) > (prev.round || 1)) {
      SoundManager.playNewRound();
    } else if (state.turn && state.turn !== prev.turn) {
      if (state.turn === AuthSystem.currentUser?.uid) SoundManager.playYourTurn();
      else SoundManager.playNextTurn();
      return;
    }
    if (state.turn && state.turn !== prev.turn && state.turn === AuthSystem.currentUser?.uid) {
      setTimeout(() => SoundManager.playYourTurn(), 700);
    }
  },

  onBattleStateChange(state) {
    // A primeira leitura só registra o estado: quem entra no meio da
    // batalha não deve ouvir o som de início.
    if (this._soundStateReady) this._battleSounds(this._lastSoundState, state);
    this._soundStateReady = true;
    this._lastSoundState = state ? { active: state.active, round: state.round, turn: state.turn } : null;

    if (!state) return;

    if (state.active && state.initiative) {
      this.updateBattleUI(true);
      if (!RoomSystem.isMaster) {
        this.renderInitiativePanelForPlayers(state.initiative);
      } else {
        this.updateTurnIndicator(state);
      }
    } else {
      this.updateBattleUI(false);
    }
  },

  updateBattleUI(active) {
    const indicator = document.getElementById('battleIndicator');
    const toggleBtn = document.getElementById('toggleBattleBtn');

    if (indicator) {
      indicator.classList.toggle('active', active);
    }

    if (toggleBtn && RoomSystem.isMaster) {
      toggleBtn.textContent = active ? 'Desativar Batalha' : 'Ativar Batalha';
      toggleBtn.classList.toggle('btn-danger', active);
      toggleBtn.classList.toggle('btn-success', !active);
    }

    document.body.classList.toggle('battle-mode', active);
  },

  updateTurnIndicator(state) {
    const container = document.getElementById('turnIndicator');
    if (!container || !state) return;

    if (state.turn) {
      const currentParticipant = state.initiative?.find(i =>
        (i.id || i) === state.turn
      );
      const name = typeof currentParticipant === 'object' ? currentParticipant.name : currentParticipant;

      container.innerHTML = `
        <div class="turn-info">
          <span class="round-badge">Rodada ${state.round || 1}</span>
          <span class="turn-name">Vez de: ${name || '---'}</span>
        </div>
      `;
      container.style.display = 'block';
    }
  },

  // ── SISTEMA DE INICIATIVA ──────────────────────────────

  // Inicia fase de iniciativa para a batalha
  async startInitiativePhase() {
    const code = RoomSystem.currentRoomCode;
    if (!code || !RoomSystem.isMaster) return;

    // Reset flags for new initiative round
    window._initiativePhaseActive = true;
    window._playerInitiativeSubmitted = false;

    // Coleta jogadores + NPCs do mapa (com espera de carregamento dos tokens)
    const players = await this.getRoomPlayers();
    let npcTokens = Object.values(MapSystem.tokens || {}).filter(
      t => t.type === 'enemy' || t.type === 'npc' || t.type === 'friendly'
    );

    // Loop de espera: aguarda tokens carregarem no MapSystem (10 tentativas a cada 300ms)
    const MAX_ATTEMPTS = 10;
    const WAIT_MS = 300;
    for (let attempt = 0; attempt < MAX_ATTEMPTS && npcTokens.length === 0; attempt++) {
      await new Promise(r => setTimeout(r, WAIT_MS));
      npcTokens = Object.values(MapSystem.tokens || {}).filter(
        t => t.type === 'enemy' || t.type === 'npc' || t.type === 'friendly'
      );
    }

    if (players.length === 0 && npcTokens.length === 0) {
      alert('Nenhum jogador ou NPC para rolar iniciativa.');
      return;
    }

    // Cria initiativeOrder: players (roll null) + NPCs (auto roll)
    const initiativeOrder = [];

    // NPCs auto-rolam 1d20 + initMod primeiro
    npcTokens.forEach(token => {
      const roll = Math.floor(Math.random() * 20) + 1;
      // Tenta pegar initMod do NPC card via MasterSystem
      let initMod = 0;
      if (window.MasterSystem?.npcCards) {
        // First try exact npcCardId match
        const npcCard = Object.values(window.MasterSystem.npcCards)
          .find(n => token.npcCardId && n.id === token.npcCardId);
        if (npcCard) {
          initMod = npcCard.initMod || 0;
        } else {
          // Fallback: try matching by type + color for tokens without npcCardId
          const matches = Object.values(window.MasterSystem.npcCards)
            .filter(n => {
              const typeMatch = n.type === token.type ||
                (n.alignment === token.type) ||
                (n.type === token.type);
              return typeMatch && n.name === token.name && n.color === token.color;
            });
          if (matches.length === 1) {
            initMod = matches[0].initMod || 0;
          } else {
            // Last resort: match by name only
            const nameMatches = Object.values(window.MasterSystem.npcCards)
              .filter(n => n.name === token.name);
            if (nameMatches.length === 1) {
              initMod = nameMatches[0].initMod || 0;
            }
          }
        }
      }
      initiativeOrder.push({
        id: token.id,
        name: token.name,
        type: 'npc',
        dexMod: initMod,
        roll: roll,
        total: roll + initMod,
        npcCardId: token.npcCardId || null,
        avatarUrl: token.avatarUrl || ''
      });
    });

    // Players vão depois dos NPCs
    players.forEach(p => {
      initiativeOrder.push({
        id: p.id,
        name: p.name,
        type: 'player',
        dexMod: p.dexMod || 0,
        roll: null,
        total: null,
        avatarUrl: p.avatarUrl || ''
      });
    });

    // Anuncia rolagens dos NPCs no chat
    const npcOrder = initiativeOrder.filter(e => e.type === 'npc');
    for (const npc of npcOrder) {
      await ChatSystem.sendMessage(
        `🔴 **${npc.name}** rolou iniciativa: 🎲 **${npc.roll}** (Mod ${npc.dexMod >= 0 ? '+' : ''}${npc.dexMod}) → **${npc.total}**`,
        'initiative'
      );
    }

    // Salva initiativeOrder no RTDB
    await set(ref(rtdb, `rooms/${code}/initiativeOrder`), initiativeOrder);

    // Guarda phase.rolls apenas para players rolarem manualmente
    const playerRolls = {};
    players.forEach(p => {
      playerRolls[p.id] = {
        id: p.id,
        name: p.name,
        dexMod: p.dexMod || 0,
        modFromSheet: !!p.modFromSheet,
        roll: null,
        total: null
      };
    });

    await set(ref(rtdb, `rooms/${code}/initiativePhase`), {
      active: true,
      rolls: playerRolls,
      startedAt: Date.now(),
      startedBy: AuthSystem.currentUser?.uid
    });

    await ChatSystem.sendMessage(
      '⏱️ Iniciativa! Jogadores rolem 1d20. NPCs já rolaram automaticamente.',
      'system'
    );

    SoundManager.playInitiative();
  },

  // Retorna jogadores da sala com dados da ficha (inclui initMod do player card)
  async getRoomPlayers() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return [];

    const players = [];
    const sheetsRef = collection(db, 'sheets', code, 'players');

    try {
      const snap = await getDocs(sheetsRef);
      const masterUid = RoomSystem.currentRoom?.masterId;

      // Carrega presença e initMods em paralelo
      const [presenceSnap, initMods] = await Promise.all([
        new Promise((resolve) => {
          onValue(ref(rtdb, `rooms/${code}/presence`), (s) => resolve(s.val()), { onlyOnce: true });
        }),
        new Promise((resolve) => {
          onValue(ref(rtdb, `rooms/${code}/playerInitMods`), (s) => resolve(s.val() || {}), { onlyOnce: true });
        })
      ]);

      snap.forEach(docSnap => {
        const s = docSnap.data();
        const uid = docSnap.id;
        if (uid === masterUid) return;

        // Iniciativa = d20 + modificador de Destreza da ficha (regra do D&D 5e).
        // O "Init" digitado no card só vale para fichas antigas, sem atributos.
        const dexVal = s.attributes?.des ?? s.attributes?.dexterity?.value ?? s.attributes?.destreza?.value;
        const fromSheet = dexVal !== undefined && dexVal !== null;
        const initMod = initMods?.[uid]?.mod;
        const finalMod = fromSheet ? modifier(dexVal) : Math.max(0, initMod ?? 0);

        const nick = presenceSnap?.[uid]?.nick || s.nick || s.name || 'Jogador';

        players.push({
          id: uid,
          name: s.name || nick || 'Jogador',
          nick: nick,
          dexMod: finalMod,
          modFromSheet: fromSheet,
          class: s.class || 'Aventureiro',
          avatarUrl: s.avatarUrl || ''
        });
      });
    } catch (e) {
      console.warn('Battle: Error fetching room players:', e);
    }

    return players;
  },

  // Submetido pelo jogador — registra o resultado da rolagem de iniciativa
  async submitInitiativeRoll(rollResult) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const playerId = AuthSystem.currentUser?.uid;
    if (!playerId) return;

    const rollVal = Array.isArray(rollResult) ? rollResult[0] : Array.isArray(rollResult?.results) ? rollResult.results[0] : parseInt(rollResult);
    if (isNaN(rollVal) || rollVal < 1 || rollVal > 20) {
      console.warn('Battle: Invalid initiative roll value:', rollResult);
      return;
    }

    const initRef = ref(rtdb, `rooms/${code}/initiativePhase`);

    try {
      const [phaseSnap, initMods] = await Promise.all([
        new Promise((resolve) => onValue(initRef, resolve, { onlyOnce: true })),
        new Promise((resolve) => onValue(ref(rtdb, `rooms/${code}/playerInitMods`), s => resolve(s.val() || {}), { onlyOnce: true }))
      ]);
      const phase = phaseSnap.val();
      if (!phase || !phase.active || !phase.rolls) {
        console.warn('Battle: Initiative phase not active');
        return;
      }

      // Try with both uid and lowercase uid fallback
      let playerEntry = phase.rolls[playerId];
      if (!playerEntry && (playerId.toLowerCase?.())) {
        // Also check lowercase variant (some RTDB keys get normalized)
        playerEntry = phase.rolls[playerId.toLowerCase()];
      }
      if (!playerEntry) {
        console.warn('Battle: Player not in initiative rolls:', playerId, 'available:', Object.keys(phase.rolls || {}));
        return;
      }

      // Previne double-submission
      if (playerEntry.roll !== null) {
        console.log('Battle: Player already submitted, skipping');
        return;
      }

      // Sempre usa o initMod do RTDB (definido pelo jogador no card); fallback para DEX (nunca negativo)
      const playerInitMod = initMods[playerId]?.mod ?? initMods[playerId.toLowerCase()]?.mod;
      const dexModVal = playerEntry.dexMod !== undefined && playerEntry.dexMod !== null ? playerEntry.dexMod : 0;
      const mod = playerEntry.modFromSheet
        ? dexModVal
        : Math.max(0, (playerInitMod !== undefined && playerInitMod !== null) ? playerInitMod : dexModVal);
      const total = rollVal + mod;

      await update(initRef, {
        [`rolls/${playerId}/roll`]: rollVal,
        [`rolls/${playerId}/total`]: total,
        [`rolls/${playerId}/mod`]: mod
      });

      console.log(`Battle: Initiative rolled for ${playerEntry.name}: ${rollVal} + ${mod} = ${total}`);

      // Send initiative result to chat in purple
      const nick = AuthSystem.currentNick || AuthSystem.currentUser?.displayName || 'Jogador';
      await ChatSystem.sendMessage(
        `**${nick}** rolou iniciativa: 🎲 **${rollVal}** (Mod ${mod >= 0 ? '+' : ''}${mod}) → **${total}**`,
        'initiative'
      );

      // Refresh from RTDB to get the correct updated rolls
      this._refreshInitiativeOrderFromRTDB();
    } catch (e) {
      console.error('Battle: Error submitting initiative roll:', e);
    }
  },

  // Atualiza local do player a ordem de iniciativa enquanto rolagens estão sendo feitas
  _onPlayerInitiativeUpdate(code, rolls) {
    const order = this._buildRealtimeOrder(rolls);
    this._cachedInitiativeOrder = order;
    this.renderInitiativePanelForPlayers(order);
  },

  // Called after submit to update with correct roll data
  _refreshInitiativeOrderFromRTDB() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;
    onValue(ref(rtdb, `rooms/${code}/initiativePhase`), (snap) => {
      const phase = snap.val();
      if (phase?.active && phase.rolls) {
        const allRolls = { ...phase.rolls };
        const order = this._buildRealtimeOrder(allRolls);
        this._cachedInitiativeOrder = order;
        this.renderInitiativePanelForPlayers(order);
      }
    }, { onlyOnce: true });
  },

  _buildRealtimeOrder(rolls) {
    if (!rolls) return [];
    // orderData tem o baseline com NPC rolls já feitos (phase.rolls tem só players)
    const orderData = this._cachedInitiativeOrder || [];
    const npcRolls = orderData.filter(p => p.type === 'npc' || p.type === 'enemy').map(p => ({ ...p }));

    const playerRolls = Object.values(rolls).map(p => ({
      id: p.id,
      name: p.name,
      type: 'player',
      dexMod: p.mod ?? p.dexMod ?? 0,
      roll: p.roll !== undefined && p.roll !== null ? p.roll : null,
      total: p.total !== undefined && p.total !== null ? p.total : null,
      avatarUrl: p.avatarUrl || ''
    }));

    const all = [...playerRolls, ...npcRolls];
    // Ordena por total desc, nulls por último
    all.sort((a, b) => {
      if (a.total === null && b.total === null) return 0;
      if (a.total === null) return 1;
      if (b.total === null) return -1;
      return b.total - a.total;
    });
    return all;
  },

  // Mestre finaliza a fase de iniciativa e resolve a ordem
  async finalizeInitiative() {
    const code = RoomSystem.currentRoomCode;
    if (!code || !RoomSystem.isMaster) return;

    try {
      const [phaseData, orderData, initMods] = await Promise.all([
        new Promise((resolve) => {
          onValue(ref(rtdb, `rooms/${code}/initiativePhase`), (s) => resolve(s.val()), { onlyOnce: true });
        }),
        new Promise((resolve) => {
          onValue(ref(rtdb, `rooms/${code}/initiativeOrder`), (s) => resolve(s.val() || []), { onlyOnce: true });
        }),
        new Promise((resolve) => {
          onValue(ref(rtdb, `rooms/${code}/playerInitMods`), (s) => resolve(s.val() || {}), { onlyOnce: true });
        })
      ]);

      if (!phaseData?.rolls && !orderData?.length) {
        console.warn('Battle: No initiative data to finalize');
        return;
      }

      // Rebuild final order from scratch using orderData + phase rolls
      const orderItems = orderData || [];
      const finalOrder = orderItems.map(item => {
        if (item.type === 'player' && phaseData?.rolls?.[item.id]?.roll !== null) {
          const phaseRoll = phaseData.rolls[item.id];
          const resolvedMod = phaseRoll.mod !== undefined && phaseRoll.mod !== null ? phaseRoll.mod : (phaseRoll.total - phaseRoll.roll);
          return {
            ...item,
            roll: phaseRoll.roll !== undefined && phaseRoll.roll !== null ? phaseRoll.roll : 0,
            total: phaseRoll.total !== undefined && phaseRoll.total !== null ? phaseRoll.total : 0,
            mod: resolvedMod,
            dexMod: resolvedMod,
            npcCardId: item.npcCardId || null,
            avatarUrl: item.avatarUrl || ''
          };
        }
        return {
          ...item,
          roll: item.roll ?? null,
          total: item.total ?? null,
          dexMod: item.dexMod ?? 0,
          npcCardId: item.npcCardId || null,
          avatarUrl: item.avatarUrl || ''
        };
      });

      // Ordena por total (decrescente), null por último
      finalOrder.sort((a, b) => {
        if (a.total === null && b.total === null) return 0;
        if (a.total === null) return 1;
        if (b.total === null) return -1;
        return b.total - a.total;
      });

      if (finalOrder.length === 0) {
        console.warn('Battle: No valid participants');
        return;
      }

      // Limpa phase e salva ordem final
      await set(ref(rtdb, `rooms/${code}/initiativePhase`), null);
      await set(ref(rtdb, `rooms/${code}/initiativeOrder`), finalOrder);

      // Delay de 3s para evitar conflitos de comunicação
      await new Promise(r => setTimeout(r, 3000));

      // Inicia a batalha
      await this.startBattleWithInitiative(finalOrder);
    } catch (e) {
      console.error('Battle: Error finalizing initiative:', e);
    }
  },

  async startBattleWithInitiative(initiativeOrder) {
    const code = RoomSystem.currentRoomCode;
    if (!code || !RoomSystem.isMaster) return;

    const sanitized = initiativeOrder
      .filter(p => p && p.id && p.name)
      .map(p => ({
        id: p.id,
        name: p.name,
        initiative: p.total ?? 0,
        type: p.type || 'player',
        roll: p.roll ?? null,
        dexMod: p.mod ?? p.dexMod ?? 0,
        npcCardId: p.npcCardId || null,
        avatarUrl: p.avatarUrl || ''
      }));

    if (sanitized.length === 0) {
      console.error('Battle: No valid participants to start battle');
      return;
    }

    await set(ref(rtdb, `rooms/${code}/battleState`), {
      active: true,
      round: 1,
      turn: sanitized[0].id,
      initiative: sanitized,
      pendingAction: null,
      lastModified: Date.now()
    });

    await ChatSystem.sendMessage('⚔️ Batalha iniciada!', 'system');

    this.initiative = sanitized;
    this.turnIndex = 0;

    document.getElementById('initiativeModal')?.remove();
  },

  // ── PAINEL DE INICIATIVA DRAGGABLE (MESTRE) ─────────

  // Subescreve a ordem de iniciativa via drag & drop
  async reorderInitiative(order) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;
    await set(ref(rtdb, `rooms/${code}/initiativeOrder`), order);

    // Atualiza battleState se a batalha já estiver ativa
    const battleState = this.battleState;
    if (battleState?.active) {
      await update(ref(rtdb, `rooms/${code}/battleState/initiative`), order.map(p => ({
        id: p.id,
        name: p.name,
        initiative: p.total ?? 0,
        type: p.type || 'player',
        roll: p.roll ?? null,
        dexMod: p.mod ?? p.dexMod ?? 0,
        npcCardId: p.npcCardId || null,
        avatarUrl: p.avatarUrl || ''
      })));

      // Se o turno atual mudou de posição, ajusta turnIndex
      if (battleState.turn) {
        const newIdx = order.findIndex(p => p.id === battleState.turn);
        if (newIdx >= 0) this.turnIndex = newIdx;
      }
    }
  },

  // Adiciona NPC à iniciativa com roll automático
  async addNpcToInitiative(npcId) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    // Tenta pegar do MasterSystem, senão do mapa
    let npc = null;
    if (window.MasterSystem?.npcCards?.[npcId]) {
      npc = window.MasterSystem.npcCards[npcId];
    }

    if (!npc) {
      const token = Object.values(MapSystem.tokens || {}).find(t => t.npcCardId === npcId);
      if (token) npc = token;
    }

    if (!npc) return;

    const roll = Math.floor(Math.random() * 20) + 1;
    const initMod = npc.initMod || 0;
    const entry = {
      id: npc.id || `npc_init_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: npc.name,
      type: 'npc',
      dexMod: initMod,
      roll: roll,
      total: roll + initMod,
      npcCardId: npcId,
      avatarUrl: npc.avatarUrl || ''
    };

    // Adiciona ao initiativeOrder no RTDB
    const orderSnap = await new Promise((resolve) => {
      onValue(ref(rtdb, `rooms/${code}/initiativeOrder`), (s) => resolve(s.val() || []), { onlyOnce: true });
    });

    orderSnap.push(entry);
    await set(ref(rtdb, `rooms/${code}/initiativeOrder`), orderSnap);

    // Se batalha ativa, atualiza battleState.initiative também
    if (this.battleState?.active) {
      await set(ref(rtdb, `rooms/${code}/battleState/initiative`), orderSnap);
    }
  },

  subscribeToInitiativeOrder() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const orderRef = ref(rtdb, `rooms/${code}/initiativeOrder`);
    const listener = onValue(orderRef, (snap) => {
      const order = snap.val();
      if (order && Array.isArray(order)) {
        this._cachedInitiativeOrder = order;
        if (RoomSystem.isMaster) {
          this.renderInitiativePanel(order);
        } else {
          this.renderInitiativePanelForPlayers(order);
        }
      } else {
        // Remove painéis se iniciativa não existe
        this._cachedInitiativeOrder = null;
        document.getElementById('initiativePanel')?.remove();
        document.getElementById('initiativePanelPlayers')?.remove();
      }
    });

    this.initiativeListeners.push({ ref: orderRef, listener });

    // Players also subscribe to initiativePhase for real-time sorted ordering
    if (!RoomSystem.isMaster) {
      const phaseRef = ref(rtdb, `rooms/${code}/initiativePhase`);
      const phaseListener = onValue(phaseRef, (snap) => {
        const phase = snap.val();
        if (!phase || !phase.active || !phase.rolls) {
          window._initiativePhaseActive = false;
          return;
        }

        // Track initiative phase state for d20 auto-capture
        window._initiativePhaseActive = true;

        // If current player already rolled, set flag
        const myUid = AuthSystem.currentUser?.uid;
        if (phase.rolls[myUid]?.roll !== null && phase.rolls[myUid]?.roll !== undefined) {
          window._playerInitiativeSubmitted = true;
        }

        // Build merged order: player rolls + existing npc rolls
        const allRolls = { ...phase.rolls };
        const order = this._buildRealtimeOrder(allRolls);
        this._cachedInitiativeOrder = order;
        this.renderInitiativePanelForPlayers(order);
      }, (err) => {
        console.error('Battle: initiativePhase subscription error:', err);
      });

      this.initiativeListeners.push({ ref: phaseRef, listener: phaseListener });
    }
  },

  renderInitiativePanel(order) {
    const container = document.getElementById('initiativePanel');
    if (!container) {
      // Cria painel se não existe
      this.createInitiativePanel();
      this.renderInitiativePanel(order);
      return;
    }

    const list = container.querySelector('.initiative-list');
    if (!list) return;

    if (!order.length) {
      list.innerHTML = '<p class="text-muted" style="font-size:0.8rem;padding:8px;">Nenhum participante</p>';
      return;
    }

    list.innerHTML = order.map((p, idx) => {
      const pos = idx + 1;
      const isFirst = pos === 1;
      const roll = p.roll ?? '?';
      const modStr = p.dexMod >= 0 ? `+${p.dexMod}` : `${p.dexMod}`;
      const total = p.total ?? '';
      const typeLabel = p.type === 'npc' ? '<img class="status-icon" src="/img/ui/markers/batalha.png" alt="NPC" style="display:inline;vertical-align:-3px;">' : '';

      return `
        <div class="initiative-item" draggable="true" data-idx="${idx}"
          style="display:flex;align-items:center;gap:8px;padding:6px 8px;margin:3px 0;background:#141226;
            border-radius:2px;border-left:3px solid ${isFirst ? '#c9a84c' : '#3a3760'};
            cursor:grab;user-select:none;">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;
            border-radius:50%;font-size:0.7rem;font-weight:bold;flex-shrink:0;
            ${isFirst ? 'background:#c9a84c;color:#25243f;' : 'background:#3a3760;color:#8a7f9a;'}">
            ${pos}
          </span>
          <span style="flex:1;color:#e8d8b0;font-size:0.8rem;font-family:var(--font-ui);">
            ${typeLabel} ${escapeHtml(p.name)}
          </span>
          <span style="color:#b8a888;font-size:0.7rem;font-family:var(--font-ui);">
            ${roll} ${modStr} = ${total}
          </span>
          <button class="remove-init-btn icon-btn" data-idx="${idx}" title="Remover">✕</button>
        </div>
      `;
    }).join('');

    // Setup drag events
    list.querySelectorAll('.initiative-item').forEach(item => {
      item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', item.dataset.idx);
        item.style.opacity = '0.4';
      });
      item.addEventListener('dragend', () => {
        item.style.opacity = '1';
      });
    });

    list.addEventListener('dragover', (e) => { e.preventDefault(); });

    list.addEventListener('drop', (e) => {
      e.preventDefault();
      const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
      const targetItem = e.target.closest('.initiative-item');
      if (!targetItem) return;
      const toIdx = parseInt(targetItem.dataset.idx);
      if (isNaN(fromIdx) || isNaN(toIdx)) return;

      const newOrder = [...order];
      const [moved] = newOrder.splice(fromIdx, 1);
      newOrder.splice(toIdx, 0, moved);

      this.reorderInitiative(newOrder);
    });

    // Remove NPC button
    list.querySelectorAll('.remove-init-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx);
        const newOrder = [...order];
        newOrder.splice(idx, 1);
        await this.reorderInitiative(newOrder);
      });
    });
  },

  renderInitiativePanelForPlayers(order) {
    let container = document.getElementById('initiativePanelPlayers');
    if (!container) {
      const mapViewer = document.getElementById('mapViewer');
      if (!mapViewer) return;
      container = document.createElement('div');
      container.id = 'initiativePanelPlayers';
      mapViewer.parentNode.insertBefore(container, mapViewer);
    }

    if (!order.length) {
      container.innerHTML = '';
      return;
    }

    const isMyTurn = this.battleState?.active && this.battleState?.turn === AuthSystem.currentUser?.uid;
    const myId = AuthSystem.currentUser?.uid;

    // Only show roll button if phase is still active and player hasn't rolled yet
    const phaseActive = this._phaseActive !== false;
    const myEntry = order.find(p => p.id === myId);
    const needsToRoll = phaseActive && myEntry && (myEntry.roll === null || myEntry.roll === undefined);

    let rollButtonHtml = '';
    if (needsToRoll) {
      rollButtonHtml = `
        <div style="padding:8px;margin-bottom:6px;background:rgba(139,92,246,0.1);border:1px solid rgba(139,92,246,0.3);border-radius:2px;text-align:center;">
          <div style="color:#c9b4f0;font-size:0.75rem;margin-bottom:6px;font-family:var(--font-ui);">Sua vez de rolar iniciativa!</div>
          <button id="playerInitRollBtn" class="btn btn-primary btn-lg">
            <img class="dice-icon" src="/img/ui/dice/d20.png" alt=""> Rolar 1d20
          </button>
        </div>
      `;
    } else if (myEntry && myEntry.roll !== null && myEntry.roll !== undefined) {
      const rollDisplay = myEntry.roll !== undefined && myEntry.roll !== null ? myEntry.roll : '?';
      const modVal = myEntry.dexMod !== undefined && myEntry.dexMod !== null ? myEntry.dexMod : 0;
      const totalDisplay = myEntry.total !== undefined && myEntry.total !== null ? myEntry.total : '';
      const modStr = modVal >= 0 ? `+${modVal}` : `${modVal}`;
      rollButtonHtml = `
        <div style="padding:6px 8px;margin-bottom:6px;background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.3);border-radius:2px;text-align:center;">
          <span style="color:#6abf78;font-size:0.8rem;font-family:var(--font-ui);">Iniciativa: ${rollDisplay} ${modStr} = ${totalDisplay}</span>
        </div>
      `;
    }

    // Filtra: mostra NPCs e players que já rolaram (esconde players sem rolagem)
    const visibleOrder = order.filter(p => p.type === 'npc' || p.type === 'enemy' || (p.roll !== null && p.roll !== undefined));
    // Ordena por total desc, nulls por último
    visibleOrder.sort((a, b) => {
      if (a.total === null && b.total === null) return 0;
      if (a.total === null) return 1;
      if (b.total === null) return -1;
      return b.total - a.total;
    });

    container.innerHTML = `
      <div class="inner-box" style="padding:8px;margin-bottom:8px;">
        <h4 style="color:#f4d78a;margin:0 0 6px;font-family:var(--font-ui);font-size:0.75rem;letter-spacing:1px;"><img class="ui-icon ui-icon-sm" src="/img/ui/markers/batalha.png" alt="">Iniciativa — Rodada ${this.battleState?.round || 1}</h4>
        ${rollButtonHtml}
        <div class="initiative-list-players">
          ${visibleOrder.map((p, idx) => {
            const pos = idx + 1;
            const isFirst = pos === 1;
            const isCurrent = this.battleState?.turn === (p.id || p);
            const roll = p.roll !== undefined && p.roll !== null ? p.roll : '?';
            const modVal = p.dexMod !== undefined && p.dexMod !== null ? p.dexMod : 0;
            const modStr = modVal >= 0 ? `+${modVal}` : `${modVal}`;
            const total = p.total !== undefined && p.total !== null ? p.total : '';
            const typeLabel = p.type === 'npc' || p.type === 'enemy' ? '<img class="status-icon" src="/img/ui/markers/batalha.png" alt="NPC" style="display:inline;vertical-align:-3px;">' : '';
            return `<div style="display:flex;align-items:center;gap:8px;padding:4px 8px;margin:2px 0;
              border-radius:2px;background:#141226;
              border-left:3px solid ${isCurrent ? '#c9a84c' : isFirst ? '#4a4770' : '#3a3760'};
              ${isCurrent ? 'background:rgba(201,168,76,0.15);' : ''}">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;
                border-radius:50%;font-size:0.65rem;font-weight:bold;
                ${isFirst ? 'background:#c9a84c;color:#25243f;' : 'background:#3a3760;color:#8a7f9a;'}">${pos}</span>
              <span style="flex:1;color:#e8d8b0;font-size:0.75rem;font-family:var(--font-ui);">
                ${typeLabel} ${escapeHtml(p.name)} ${p.id === myId ? '(você)' : ''}
                ${isCurrent && isMyTurn ? '<span style="color:#6abf78;font-weight:bold;"> — SUA VEZ!</span>' : ''}
              </span>
              <span style="color:#b8a888;font-size:0.65rem;font-family:var(--font-ui);">${roll} ${modStr} = ${total}</span>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;

    const rollBtn = document.getElementById('playerInitRollBtn');
    if (rollBtn && needsToRoll) {
      rollBtn.addEventListener('click', async () => {
        if (rollBtn.disabled) return;

        rollBtn.disabled = true;
        rollBtn.innerHTML = 'Rolando...';

        const rollVal = Math.floor(Math.random() * 20) + 1;

        // Submit roll to RTDB — submit calculates mod and total authoritatively
        await this.submitInitiativeRoll({ results: [rollVal] });

        // Small delay then refresh panel from authoritative source (phase rolls in RTDB)
        setTimeout(() => {
          this._renderPanelWithPhase();
        }, 300);

        SoundManager.playRoll({ notation: '1d20', isCritical: rollVal === 20, isFumble: rollVal === 1 });
      });
    }
  },

  createInitiativePanel() {
    if (!RoomSystem.isMaster) return;
    // Na mesa nova a ordem de turno fica na faixa do grupo, em cima
    const sidebar = document.querySelector('.mesa-top') || document.querySelector('.sidebar-right');
    if (!sidebar) return;

    const panel = document.createElement('div');
    panel.id = 'initiativePanel';
    panel.innerHTML = `
      <div class="panel">
        <h3 class="panel-title"><img class="ui-icon" src="/img/ui/markers/batalha.png" alt="">Iniciativa</h3>
        <div class="initiative-list"></div>
        <div id="npcInitDropdown" style="margin-top:8px;display:flex;gap:4px;align-items:center;">
          <select id="npcInitSelect" style="flex:1;background:#141226;border:1px solid #8f7a3f;color:#e8d8b0;padding:4px;border-radius:2px;font-size:0.7rem;">
            <option value="">+ Adicionar NPC</option>
          </select>
          <button id="addNpcInitBtn" class="btn btn-xs btn-primary">OK</button>
        </div>
      </div>
    `;

    panel.className = 'mesa-initiative';
    sidebar.appendChild(panel);

    // Wire up the add NPC button
    document.getElementById('addNpcInitBtn')?.addEventListener('click', () => {
      const select = document.getElementById('npcInitSelect');
      if (select?.value) {
        this.addNpcToInitiative(select.value);
        select.value = '';
      }
    });
  },

  // Atualiza dropdown de NPCs no painel de iniciativa
  updateInitiativeNpcDropdown() {
    const select = document.getElementById('npcInitSelect');
    if (!select) return;

    select.innerHTML = '<option value="">+ Adicionar NPC</option>';
    if (window.MasterSystem?.npcCards) {
      Object.values(window.MasterSystem.npcCards).forEach(npc => {
        const opt = document.createElement('option');
        opt.value = npc.id;
        opt.textContent = npc.name;
        select.appendChild(opt);
      });
    }
  },

  // Exibe modal ao mestre com tracking da iniciativa
  showInitiativeTrackerModal() {
    const existing = document.getElementById('initiativeModal');
    if (existing) existing.remove();

    const code = RoomSystem.currentRoomCode;
    const initRef = ref(rtdb, `rooms/${code}/initiativePhase`);

    const modal = document.createElement('div');
    modal.id = 'initiativeModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);display:flex;align-items:center;justify-content:center;z-index:10000;';
    modal.innerHTML = `
      <div class="npc-modal-box" style="padding:12px;min-width:min(400px, 92vw);max-width:500px;width:90%;">
        <h3 style="color:#f4d78a;margin:0 0 16px;font-size:1.1rem;letter-spacing:1px;"><img class="ui-icon" src="/img/ui/markers/aguardando.png" alt="">Fase de Iniciativa</h3>
        <p style="color:#b8a888;font-size:0.85rem;margin:0 0 12px;">Aguardando jogadores rolarem 1d20...</p>
        <div id="initiativeRollList" style="max-height:300px;overflow-y:auto;font-size:0.85rem;"></div>
        <div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end;">
          <button id="finalizeInitBtn" class="btn btn-success">
            Finalizar Iniciativa
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Listener em tempo real dos resultados
    onValue(initRef, (snap) => {
      const phase = snap.val();
      if (!phase || !phase.rolls) return;

      const list = document.getElementById('initiativeRollList');
      if (!list) return;

      const entries = Object.values(phase.rolls);
      list.innerHTML = entries.map(p => {
        const modLabel = p.mod !== undefined && p.mod !== null
          ? `Init: ${p.mod >= 0 ? '+' : ''}${p.mod}`
          : `DES: ${p.dexMod >= 0 ? "+" : ""}${p.dexMod}`;
        return `
        <div style="display:flex;align-items:center;gap:10px;padding:8px;margin-bottom:4px;background:#141226;border-radius:2px;
          border-left:3px solid ${p.roll !== null ? '#6abf78' : '#8a7f9a'};">
          <span style="flex:1;color:#e8d8b0;">${escapeHtml(p.name)}</span>
          <span style="color:#8f7a3f;font-size:0.75rem;">${modLabel}</span>
          <span style="color:#f4d78a;font-family:var(--font-ui);min-width:50px;text-align:right;">
            ${p.roll !== null ? `🎲 ${p.roll} ${modLabel.includes('+') ? '+' : ''}→ <strong style="color:#6abf78;font-size:1.1rem;">${p.total}</strong>` : '<em style="color:#8a7f9a;">Aguardando...</em>'}
          </span>
        </div>
      `}).join('');
    }, { onlyOnce: false });

    const finalizeBtn = document.getElementById('finalizeInitBtn');
    if (finalizeBtn) {
      finalizeBtn.addEventListener('click', async () => {
        await this.finalizeInitiative();
      });
    }

    // Fecha ao clicar fora
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.style.display = 'none'; // só esconde, não remove
        // Mostra botão para reabrir
        const reopenBtn = document.getElementById('reopenInitiativeBtn');
        if (reopenBtn) reopenBtn.style.display = 'inline-block';
      }
    });
  },

  // Exibe modal ao jogador para rolar iniciativa
  subscribeToInitiativePhaseForPlayers(code) {
    const initRef = ref(rtdb, `rooms/${code}/initiativePhase`);
    const initiativeOrderRef = ref(rtdb, `rooms/${code}/initiativeOrder`);

    // Listen to BOTH order and phase changes so the panel updates in realtime
    onValue(initiativeOrderRef, (orderSnap) => {
      const order = orderSnap.val() || [];
      this._cachedInitiativeOrder = order;
      this._renderPanelWithPhase();
    });

    onValue(initRef, (phaseSnap) => {
      const phase = phaseSnap.val();
      this._phaseActive = phase?.active || false;
      this._initPhaseRolls = phase?.rolls || {};
      this._renderPanelWithPhase();
    });
  },

  _renderPanelWithPhase() {
    if (RoomSystem.isMaster) return;
    const phaseRolls = this._initPhaseRolls || {};
    const phaseActive = this._phaseActive || false;

    // If phase was never set yet, wait
    if (!phaseActive && this._phaseActive === undefined) return;

    // Build the complete order from cached initiativeOrder (NPCs) + phase (players)
    const cached = this._cachedInitiativeOrder || [];
    const npcEntries = cached.filter(p => p.type === 'npc' || p.type === 'enemy').map(p => ({
      id: p.id,
      name: p.name,
      type: p.type,
      dexMod: p.dexMod !== undefined && p.dexMod !== null ? p.dexMod : 0,
      roll: p.roll !== undefined && p.roll !== null ? p.roll : null,
      total: p.total !== undefined && p.total !== null ? p.total : null,
      npcCardId: p.npcCardId || null,
      avatarUrl: p.avatarUrl || ''
    }));

    const playerEntries = Object.values(phaseRolls).map(p => ({
      id: p.id,
      name: p.name,
      type: 'player',
      dexMod: p.mod !== undefined && p.mod !== null ? p.mod : (p.dexMod !== undefined && p.dexMod !== null ? p.dexMod : 0),
      roll: p.roll !== undefined && p.roll !== null ? p.roll : null,
      total: p.total !== undefined && p.total !== null ? p.total : null,
      avatarUrl: p.avatarUrl || ''
    }));

    const all = [...playerEntries, ...npcEntries];
    all.sort((a, b) => {
      if (a.total === null && b.total === null) return 0;
      if (a.total === null) return 1;
      if (b.total === null) return -1;
      return b.total - a.total;
    });

    this.renderInitiativePanelForPlayers(all);
  },

  async startBattle() {
    const code = RoomSystem.currentRoomCode;
    if (!code || !RoomSystem.isMaster) return;

    // Inicia a fase de iniciativa (players + auto-roll NPCs)
    await this.startInitiativePhase();

    // Exibe painel de iniciativa draggable
    const orderSnap = await new Promise((resolve) => {
      onValue(ref(rtdb, `rooms/${code}/initiativeOrder`), (s) => resolve(s.val() || []), { onlyOnce: true });
    });
    this.renderInitiativePanel(orderSnap);
    this.updateInitiativeNpcDropdown();

    // Atualiza dropdown periodicamente quando NPCs mudam
    const updateInterval = setInterval(() => {
      this.updateInitiativeNpcDropdown();
    }, 3000);

    // Guarda intervalo para cleanup
    this._npcUpdateInterval = updateInterval;
  },

  async rollInitiative() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return [];

    const participants = [];

    Object.values(MapSystem.tokens || {}).forEach(token => {
      if (token.type !== 'object') {
        participants.push({
          id: token.id,
          name: token.name,
          type: token.type,
          initiative: Math.floor(Math.random() * 20) + 1
        });
      }
    });

    const sheetsRef = collection(db, 'sheets', code, 'players');
    const snap = await getDocs(sheetsRef);

    snap.forEach(doc => {
      const sheet = doc.data();
      if (sheet.name) {
        participants.push({
          id: doc.id,
          name: sheet.name,
          type: 'player',
          initiative: Math.floor(Math.random() * 20) + 1
        });
      }
    });

    participants.sort((a, b) => b.initiative - a.initiative);

    return participants;
  },

  async endBattle() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    // Delay de 3s para evitar conflitos de comunicação
    await new Promise(r => setTimeout(r, 3000));

    // Limpa TUDO — reset completo para nova batalha
    await set(ref(rtdb, `rooms/${code}/battleState`), {
      active: false,
      round: 0,
      turn: null,
      initiative: null,
      pendingAction: null,
      lastModified: Date.now()
    });
    await set(ref(rtdb, `rooms/${code}/initiativePhase`), null);
    await set(ref(rtdb, `rooms/${code}/initiativeOrder`), null);

    await ChatSystem.sendMessage('🏆 **BATALHA ENCERRADA!** A situação foi resolvida.', 'system');

    this.battleState = null;
    this.initiative = [];
    this.turnIndex = 0;
    this._cachedInitiativeOrder = null;
    window._initiativePhaseActive = false;
    window._playerInitiativeSubmitted = false;
    document.getElementById('initiativeModal')?.remove();
    document.getElementById('initiativePanel')?.remove();
    document.getElementById('initiativePanelPlayers')?.remove();
  },

  async nextTurn() {
    const code = RoomSystem.currentRoomCode;
    if (!code || !this.battleState?.active) return;

    // Delay de 3s para evitar conflitos de comunicação
    await new Promise(r => setTimeout(r, 3000));

    this.turnIndex++;

    // Ciclo: ao chegar no último, volta ao primeiro e incrementa rodada
    if (this.turnIndex >= this.battleState.initiative.length) {
      this.turnIndex = 0;
    }

    // Voltou ao primeiro da ordem: começa uma nova rodada
    const currentRound = this.battleState.round || 1;
    const newRound = this.turnIndex === 0 ? currentRound + 1 : currentRound;

    await update(ref(rtdb, `rooms/${code}/battleState`), {
      turn: this.battleState.initiative[this.turnIndex]?.id,
      round: newRound
    });
  },

  // Fim de turno — chamado pelo jogador (se for sua vez) ou pelo mestre
  async endTurn() {
    const code = RoomSystem.currentRoomCode;
    if (!code || !this.battleState?.active) return;

    // Verifica permissão: dono do turno ou mestre
    const currentTurnParticipant = this.battleState.initiative[this.turnIndex];
    const isMyTurn = currentTurnParticipant?.id === AuthSystem.currentUser?.uid;
    const isMaster = RoomSystem.isMaster;

    if (!isMyTurn && !isMaster) return;

    await this.nextTurn();
  },

  parsePlayerAction(message, playerId) {
    const abilities = this.playerAbilities[playerId] || [];
    const normalizedMessage = message.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    for (const ability of abilities) {
      const keywords = ability.keyWords || [ability.name?.toLowerCase()];

      const match = keywords.some(keyword => {
        const normalizedKeyword = keyword.toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        return normalizedMessage.includes(normalizedKeyword);
      });

      if (match) {
        const target = this.extractTarget(message, ability.name);

        return {
          detected: true,
          ability: ability,
          target: target,
          dice: rollNotation(ability.dice, ability.bonus), // bônus do ataque entra na rolagem
          playerId: playerId
        };
      }
    }

    return { detected: false };
  },

  extractTarget(message, abilityName) {
    const patterns = [
      /(?:no?|no|in|vs|versus)\s+(.+?)(?:\s+e|\s*$)/i,
      /(?:alvo|target)\s*:?\s*(.+?)(?:\s*$)/i
    ];

    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return null;
  },

  // Dano vai para a fonte da vida (ficha ou card do NPC); a peça é espelhada
  // pelo painel do mestre. Peças sem fonte (objetos) são atualizadas direto.
  async applyDamage(targetId, damage) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const token = MapSystem.tokens?.[targetId];
    if (token) {
      const oldHP = token.hp || 0;
      const newHP = Math.max(0, oldHP - damage);
      const hasSource = await Vitals.writeForToken(token, { hp: newHP });
      if (!hasSource) await MapSystem.updateToken(targetId, { hp: newHP });

      if (token.type === 'player') {
        // Herói não sai do tabuleiro: fica caído até ser curado
        SoundManager.playHpChange(oldHP, newHP, token.hpMax);
        if (newHP <= 0 && oldHP > 0) {
          await ChatSystem.sendMessage(`**${token.name}** caiu inconsciente!`, 'system');
        }
      } else if (newHP <= 0) {
        await this.handleTokenDeath(targetId);
      } else if (!token.npcCardId) {
        // NPCs com card tocam o som pela atualização do card
        SoundManager.play('combate/impacto');
      }
      return;
    }

    // Sem peça no tabuleiro: altera direto a ficha do jogador
    const sheet = this.participantsData[targetId];
    if (sheet) {
      const oldHP = sheet.hp || 0;
      const newHP = Math.max(0, Math.min(sheet.hpMax || 20, oldHP - damage));
      await Vitals.updatePlayer(targetId, { hp: newHP });
      SoundManager.playHpChange(oldHP, newHP, sheet.hpMax);
      this.participantsData[targetId].hp = newHP;
    } else {
      console.warn("BattleSystem: Ficha não encontrada para aplicação de dano:", targetId);
    }
  },

  async handleTokenDeath(tokenId) {
    const token = MapSystem.tokens?.[tokenId];
    if (!token) return;

    await ChatSystem.sendMessage(`💀 **${token.name}** foi derrotado!`, 'system');
    // NPC com card: o som de derrota sai da atualização do card
    if (!token.npcCardId) SoundManager.playDeath(token.type === 'enemy' ? 'enemy' : 'monster');

    setTimeout(async () => {
      await MapSystem.removeToken(tokenId);
    }, 2000);
  },

  async processBattleAction(parsedAction) {
    if (!parsedAction?.detected) return null;

    const { ability, target, dice, playerId, mode = 'normal' } = parsedAction;

    // Habilidade sem dado (ex.: magia de efeito) não rola nada
    const rollResult = dice ? DiceSystem.roll(dice, { mode }) : { total: 0, results: [] };

    const chatMessage = {
      senderId: playerId,
      senderNick: AuthSystem.currentNick,
      text: `Usou **${ability.name}**${target ? ` contra **${target}**` : ''}!${dice ? ` 🎲 ${describeRoll(rollResult)}` : ''}`,
      type: 'battle',
      timestamp: Date.now(),
      parsedAction: {
        ability: ability.name,
        target: target,
        dice: dice,
        result: rollResult.total,
        phase: 'awaiting_master'
      },
      // Som do golpe/magia: quem recebe a mensagem toca o mesmo
      sound: SoundManager.soundForAbility(ability)
    };

    if (ability.manaCost) {
      // Lê a mana atual da ficha (a lista de habilidades não guarda recursos)
      const sheet = await Vitals.readSheet(playerId);
      const currentMana = sheet?.resources?.mana ?? 0;
      if (currentMana < ability.manaCost) {
        SoundManager.playError();
        await ChatSystem.sendMessage(`⚠️ **${AuthSystem.currentNick}** não tem mana suficiente!`, 'system');
        return null;
      }
      await updateDoc(doc(db, 'sheets', RoomSystem.currentRoomCode, 'players', playerId), {
        'resources.mana': currentMana - ability.manaCost
      });
    }

    SoundManager.playAbility(ability);
    // A rolagem da ação também entra no registro de dados da mesa
    if (dice) await DiceLog.publish(rollResult, ability.name);

    return {
      ...chatMessage,
      rollResult: rollResult
    };
  },

  async masterConfirmDamage(targetName, finalDamage, messageId) {
    const code = RoomSystem.currentRoomCode;
    if (!code || !RoomSystem.isMaster) return;

    // Nome exato primeiro; depois começo do nome; por último, parte do nome
    const wanted = String(targetName || '').trim().toLowerCase();
    const tokens = Object.values(MapSystem.tokens || {}).filter(t => t?.name);
    const targetToken = wanted && (
      tokens.find(t => t.name.toLowerCase() === wanted) ||
      tokens.find(t => t.name.toLowerCase().startsWith(wanted)) ||
      tokens.find(t => t.name.toLowerCase().includes(wanted))
    );

    if (targetToken) {
      await this.applyDamage(targetToken.id, finalDamage);
      await ChatSystem.sendMessage(
        `💥 **${targetName}** sofreu **${finalDamage}** de dano! HP: ${Math.max(0, targetToken.hp - finalDamage)}/${targetToken.hpMax}`,
        'battle'
      );
    } else {
      await ChatSystem.sendMessage(
        `💥 **${finalDamage}** de dano aplicado em **${targetName}**!`,
        'battle'
      );
    }
  },

  updateBattleDisplayWithPositions(state) {
    const indicator = document.getElementById('battleIndicator');
    const turnIndicator = document.getElementById('turnIndicator');

    if (state?.active && state.initiative) {
      indicator?.classList.add('active');
      if (turnIndicator) {
        turnIndicator.classList.add('active');

        let html = `<div class="turn-info"><span class="round-badge">Rodada ${state.round || 1}</span></div><div style="margin-top:8px;font-size:0.85rem;">`;
        state.initiative.forEach((p, idx) => {
          const isCurrentTurn = state.turn === (p.id || p);
          const posNumber = idx + 1;
          const isFirst = posNumber === 1;
          const isYourTurn = isCurrentTurn && (p.id === AuthSystem.currentUser?.uid);

          html += `
            <div style="display:flex;align-items:center;gap:6px;padding:4px 8px;margin:2px 0;border-radius:2px;
              ${isCurrentTurn ? 'background:rgba(201,168,76,0.3);' : ''}">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;
                border-radius:50%;font-size:0.75rem;font-weight:bold;
                ${isFirst ? 'background:#c9a84c;color:#25243f;' : 'background:#3a3760;color:#8a7f9a;'}">
                ${posNumber}
              </span>
              <span style="${isYourTurn ? 'color:#6abf78;font-weight:bold;' : 'color:#e8d8b0;'}">${p.name}</span>
              <span style="color:#b8a888;font-size:0.75rem;">(DEX +${p.dexMod || 0})</span>
              <span style="font-family:var(--font-ui);color:${isFirst ? '#c9a84c' : '#f4d78a'};">${p.initiative}</span>
            </div>
          `;
        });
        html += '</div>';

        turnIndicator.innerHTML = html;
      }
    } else {
      indicator?.classList.remove('active');
      turnIndicator?.classList.remove('active');
    }
  },

  cleanup() {
    this.listeners.forEach(({ ref: battleRef, listener }) => {
      off(battleRef, 'value', listener);
    });
    this.listeners = [];
    this.initiativeListeners.forEach(({ ref: orderRef, listener }) => {
      off(orderRef, 'value', listener);
    });
    this.initiativeListeners = [];
    this.battleState = null;
    this.playerAbilities = {};
    this.initiative = [];
    document.getElementById('initiativePanelPlayers')?.remove();
  }
};

export default BattleSystem;