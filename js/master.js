import { doc, updateDoc, onSnapshot, collection } from "firebase/firestore";
import { ref, onValue, set, remove } from "firebase/database";
import { rtdb, db } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';
import { MapSystem, TokenTypes } from './map.js';
import { BattleSystem } from './battle.js';
import { SoundManager } from './sounds.js';
import { escapeHtml, safeImageUrl } from './utils.js';
import { ChatSystem } from './chat.js';
import { ATTRIBUTES, modifier, formatMod, rollNotation, normalizeCharacter, describeChanges } from './character.js';
import { heroPortraitForClass, hpBarHtml } from './assets.js';
import { PIECE_GROUPS, piecesInGroup, pieceById, pieceBySrc, cardSrc } from './pieces.js';
import { npcSheetFor } from './npc-sheets.js';
import { conditionsOf, statusNames, tickConditions } from './condition-state.js';
import { conditionBadgesHtml, openConditionsModal } from './conditions-ui.js';
import { openDefensesModal, defensesSummary } from './defenses-modal.js';
import { CombatSystem } from './combat.js';
import { Vitals } from './vitals.js';
import { pickTarget } from './target-picker.js';
import { openMasterAction } from './master-action.js';
import { normalizeNpcActions, upsertNpcAction } from './npc-actions.js';

export const MasterSystem = {
  playerSheets: {},
  listeners: [],
  npcTemplates: [
    { name: 'Orc', hp: 30, type: TokenTypes.ENEMY, color: '#c0394f' },
    { name: 'Goblin', hp: 10, type: TokenTypes.ENEMY, color: '#4f9f5f' },
    { name: 'Esqueleto', hp: 20, type: TokenTypes.ENEMY, color: '#e8d8b0' },
    { name: 'Lobo', hp: 15, type: TokenTypes.ENEMY, color: '#8a7f9a' },
    { name: 'Mago', hp: 25, type: TokenTypes.NPC, color: '#5ec8e5' },
    { name: 'Aldeão', hp: 8, type: TokenTypes.NPC, color: '#8f5a2c' },
    { name: 'Guarda', hp: 20, type: TokenTypes.NPC, color: '#2b3a67' }
  ],

  async initialize() {
    if (!RoomSystem.isMaster) {
      console.warn('MasterSystem: Apenas o mestre pode inicializar');
      return;
    }
    await this.subscribeToPlayerSheets();
    this.subscribeToNpcs();
    this.subscribeToRounds();
  },

  // A cada rodada nova da batalha, as condições com duração perdem 1 rodada
  subscribeToRounds() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;
    const roundRef = ref(rtdb, `rooms/${code}/battleState`);
    let lastRound = null;
    const listener = onValue(roundRef, (snap) => {
      const state = snap.val();
      const round = state?.active ? (state.round || 1) : null;
      if (lastRound != null && round != null && round > lastRound) this.tickConditionsForRound(round);
      lastRound = round;
    });
    this.listeners.push({ ref: roundRef, listener, type: 'rtdb' });
  },

  // NPCs ficam salvos na sala (rooms/{sala}/npcs): recarregar a página não os perde.
  // Esta escuta também espelha vida/condição de cada NPC nas suas peças.
  subscribeToNpcs() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;
    const npcsRef = ref(rtdb, `rooms/${code}/npcs`);
    let first = true;
    const listener = onValue(npcsRef, (snap) => {
      const next = snap.val() || {};
      const prev = this.npcCards || {};
      Object.values(next).forEach(npc => {
        const old = prev[npc.id];
        if (old && JSON.stringify(old) === JSON.stringify(npc)) return;
        if (old && !first) this._npcHpSound(npc, old.hp);
        if (old && !first) {
          const before = conditionsOf(old).map(c => c.name);
          const added = conditionsOf(npc).find(c => !before.includes(c.name));
          if (added) SoundManager.playStatus(added.name);
        }
        this._renderNpcCard(npc);
        this._syncNpcToken(npc.id, { hp: npc.hp, hpMax: npc.hpMax, name: npc.name, status: npc.status, conditions: conditionsOf(npc) });
      });
      Object.keys(prev).filter(id => !next[id]).forEach(id => {
        document.getElementById(`npc-card-${id}`)?.remove();
      });
      this.npcCards = next;
      first = false;
    });
    this.listeners.push({ ref: npcsRef, listener, type: 'rtdb' });
  },

  _saveNpc(npcId, fields) {
    const code = RoomSystem.currentRoomCode;
    if (!code || !this.npcCards?.[npcId]) return;
    return set(ref(rtdb, `rooms/${code}/npcs/${npcId}`), { ...this.npcCards[npcId], ...fields });
  },

  async subscribeToPlayerSheets() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const sheetsRef = collection(db, 'sheets', code, 'players');

    const listener = onSnapshot(sheetsRef, (snap) => {
      snap.forEach(doc => {
        const sheet = { id: doc.id, ...doc.data() };
        const prevSheet = this.playerSheets[doc.id];
        if (prevSheet) this._logSheetChanges(prevSheet, sheet);
        if (doc.id !== AuthSystem.currentUser?.uid) {
          this.playerSheets[doc.id] = sheet;
        }
        // Qualquer mudança na ficha (dano, poção, condição, avatar) vai para a peça
        this.syncPlayerToken(doc.id, sheet);
      });
      this.renderPlayerSheets();
    });

    this.listeners.push({ ref: sheetsRef, listener, type: 'firestore' });
  },

  // Contra "espertinhos": toda mudança na construção do personagem durante a
  // mesa (atributo, vida máx., ataque, item novo) vai para o chat, à vista de todos.
  // Só o mestre escreve o aviso, para não sair repetido.
  sheetChanges: {},
  _ownEdits: {},
  _logSheetChanges(before, after) {
    const name = after.name || 'Jogador';
    let lines;
    if (after.characterId && before.characterId !== after.characterId) {
      lines = ['trocou de personagem'];
      ChatSystem.sendMessage(`📜 **${name}** chegou à mesa com outro personagem. O mestre vai conferir a ficha.`, 'system');
    } else {
      lines = describeChanges(before, after);
      // Vida máxima mudada pelo próprio mestre há pouco não é "edição do jogador"
      if (Date.now() - (this._ownEdits[after.id] || 0) < 5000) lines = lines.filter(l => !l.startsWith('Vida máx.'));
      if (!lines.length) return;
      ChatSystem.sendMessage(`📝 **${name}** alterou a ficha: ${lines.join(', ')}.`, 'system');
    }
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    this.sheetChanges[after.id] = [...(this.sheetChanges[after.id] || []), ...lines.map(l => `${time} · ${l}`)].slice(-20);
  },

  // Ficha completa de um jogador para o mestre conferir
  showSheetReview(playerId) {
    const sheet = this.playerSheets[playerId];
    if (!sheet) return;
    const c = normalizeCharacter(sheet);
    const changes = this.sheetChanges[playerId] || [];
    const list = (title, rows) => rows.length ? `<h4>${title}</h4><ul>${rows.map(r => `<li>${r}</li>`).join('')}</ul>` : '';

    const modal = document.createElement('div');
    modal.className = 'modal-overlay-npc';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:9999;';
    modal.innerHTML = `
      <div class="npc-modal-box review-box" role="dialog" aria-modal="true" aria-label="Ficha de ${escapeHtml(c.name)}">
        <div class="review-head">
          <img src="${safeImageUrl(c.avatarUrl) || heroPortraitForClass(c.class)}" alt="" class="pixel">
          <div>
            <b>${escapeHtml(c.name)}</b>
            <small>${escapeHtml(c.class)}${c.race ? ' · ' + escapeHtml(c.race) : ''} · Nv. ${c.level}</small>
          </div>
          ${sheet.reviewed ? '<span class="badge badge-gold">conferida</span>' : '<span class="badge">a conferir</span>'}
        </div>
        <div class="review-stats">
          <span>CA <b>${c.ac}</b></span><span>Vida <b>${c.hp}/${c.hpMax}</b></span><span>Mana <b>${c.resources.mana}/${c.resources.manaMax}</b></span>
        </div>
        <div class="review-attrs">
          ${ATTRIBUTES.map(a => `<span><small>${a.label}</small><b>${c.attributes[a.key]}</b>${formatMod(modifier(c.attributes[a.key]))}</span>`).join('')}
        </div>
        ${list('Ataques', c.attacks.map(a => `${escapeHtml(a.name)} — ${rollNotation(a.dice, a.bonus)}`))}
        ${list('Magias', c.spells.map(a => `${escapeHtml(a.name)} — ${a.dice || 'sem dado'}${a.manaCost ? ` · ${a.manaCost} mana` : ''}`))}
        ${list('Itens', c.items.map(i => `${escapeHtml(i.name)} ×${i.quantity}${i.effect ? ` — ${escapeHtml(i.effect)}` : ''}`))}
        ${c.bio ? `<h4>História</h4><p>${escapeHtml(c.bio)}</p>` : ''}
        ${list('Alterações nesta sessão', changes.map(escapeHtml))}
        <div class="review-actions">
          <button class="btn btn-secondary btn-sm" onclick="MasterSystem.closeModal(this)">Fechar</button>
          ${sheet.reviewed
            ? `<button class="btn btn-warning btn-sm" onclick="MasterSystem.setReviewed('${playerId}', false, this)">Pedir nova conferência</button>`
            : `<button class="btn btn-success btn-sm" onclick="MasterSystem.setReviewed('${playerId}', true, this)">Aprovar ficha</button>`}
        </div>
      </div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(modal.firstElementChild); });
    document.body.appendChild(modal);
    SoundManager.playModalOpen();
  },

  async setReviewed(playerId, reviewed, el) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;
    await updateDoc(doc(db, 'sheets', code, 'players', playerId), { reviewed });
    if (reviewed) this.sheetChanges[playerId] = [];
    SoundManager.playConfirm();
    this.closeModal(el);
  },

  renderPlayerSheets() {
    const container = document.getElementById('masterPlayerSheets');
    if (!container) return;

    const sheets = Object.values(this.playerSheets);
    if (sheets.length === 0) {
      container.innerHTML = '<p class="text-muted">Nenhuma ficha de jogador ainda</p>';
      return;
    }

    container.innerHTML = sheets.map(sheet => {
      const hpPct = Math.max(0, Math.min(100, ((sheet.hp || 0) / (sheet.hpMax || 20)) * 100));
      const avatarContent = sheet.avatarUrl
        ? `<img src="${safeImageUrl(sheet.avatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`
        : `<img src="${heroPortraitForClass(sheet.class)}" class="pixel" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" alt="">`;

      return `
        <div class="party-card master-sheet-card" data-player-id="${sheet.id}" draggable="true" ondragstart="MasterSystem.onPlayerCardDragStart(event, '${sheet.id}')" title="Arraste para o tabuleiro">
          <div class="party-head">
            <span class="party-portrait">${avatarContent}</span>
            <div class="party-name">
              <b>${escapeHtml(sheet.name || 'Sem nome')}</b>
              <small>${escapeHtml(sheet.class || 'Aventureiro')} Nv.${sheet.level || 1} · CA ${normalizeCharacter(sheet).ac}</small>
            </div>
            ${sheet.reviewed ? '' : '<span class="party-flag" title="Ficha ainda não conferida">conferir</span>'}
          </div>
          ${hpBarHtml(hpPct, { small: true })}
          <div class="party-hp">
            <button class="btn btn-xs btn-danger" onclick="MasterSystem.adjustPlayerHP('${sheet.id}', -5)" aria-label="Tirar 5 de vida">-5</button>
            <button class="btn btn-xs btn-danger" onclick="MasterSystem.adjustPlayerHP('${sheet.id}', -1)" aria-label="Tirar 1 de vida">-1</button>
            <span class="party-hp-num">${sheet.tempHp ? `<span class="temp-hp" title="Escudo (vida temporária)">🛡️${sheet.tempHp}</span> ` : ''}${sheet.hp || 0}/<input type="number" value="${sheet.hpMax || 20}" min="1" title="Vida máxima"
              aria-label="Vida máxima" onchange="MasterSystem.setPlayerHPMax('${sheet.id}', this.value)"></span>
            <button class="btn btn-xs btn-success" onclick="MasterSystem.adjustPlayerHP('${sheet.id}', 1)" aria-label="Dar 1 de vida">+1</button>
            <button class="btn btn-xs btn-success" onclick="MasterSystem.adjustPlayerHP('${sheet.id}', 5)" aria-label="Dar 5 de vida">+5</button>
          </div>
          ${conditionsOf(sheet).length ? `<div class="party-status">${conditionBadgesHtml(sheet)}</div>` : ''}
          <div class="party-actions">
            <button class="btn btn-xs btn-secondary" onclick="MasterSystem.showSheetReview('${sheet.id}')">Ficha</button>
            <button class="btn btn-xs btn-secondary" onclick="MasterSystem.showStatusModal('${sheet.id}')">Condições</button>
            <button class="btn btn-xs btn-secondary" onclick="MasterSystem.dragPlayerToMap('${sheet.id}')" title="Colocar no tabuleiro">Mapa</button>
          </div>
        </div>
      `;
    }).join('');
  },

  onPlayerCardDragStart(event, playerId) {
    const sheet = this.playerSheets[playerId];
    if (!sheet) return;
    event.dataTransfer.setData('playerCard', JSON.stringify({
      playerId,
      name: sheet.name,
      avatarUrl: sheet.avatarUrl || '',
      className: sheet.class || '',
      hp: sheet.hp,
      hpMax: sheet.hpMax
    }));
    event.dataTransfer.effectAllowed = 'copy';
  },

  async dragPlayerToMap(playerId) {
    const sheet = this.playerSheets[playerId];
    if (!sheet) return;
    await MapSystem.addToken({
      name: sheet.name,
      type: 'player',
      hp: sheet.hp,
      hpMax: sheet.hpMax,
      avatarUrl: sheet.avatarUrl || '',
      className: sheet.class || '',
      color: '#c9a84c',
      ownerId: playerId
    });
  },

  async dragNpcToMap(npcId, at = {}) {
    const npc = this.npcCards?.[npcId];
    if (npc) await this.placeNpc(npc, at);
  },

  syncPlayerToken(playerId, freshSheet = null) {
    try {
      const sheet = freshSheet || this.playerSheets[playerId];
      if (!sheet) return;
      const token = Object.values(MapSystem.tokens || {}).find(t => t.ownerId === playerId);
      if (!token) return;
      const updates = {};
      const conditions = conditionsOf(sheet);
      if (token.hp !== sheet.hp || token.hpMax !== sheet.hpMax ||
          JSON.stringify(token.status || []) !== JSON.stringify(sheet.status || []) ||
          JSON.stringify(conditionsOf(token)) !== JSON.stringify(conditions)) {
        updates.hp = sheet.hp;
        updates.hpMax = sheet.hpMax;
        updates.status = sheet.status || [];
        updates.conditions = conditions;
      }
      if (token.avatarUrl !== sheet.avatarUrl) {
        updates.avatarUrl = sheet.avatarUrl || '';
      }
      if (Object.keys(updates).length > 0) {
        MapSystem.updateToken(token.id, updates);
        MapSystem.renderTokens();
      }
    } catch(e) {}
  },


  async adjustPlayerHP(playerId, delta) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const sheetRef = doc(db, 'sheets', code, 'players', playerId);
    const sheet = this.playerSheets[playerId];

    if (!sheet) return;

    const newHP = Math.max(0, Math.min(sheet.hpMax, (sheet.hp || 0) + delta));

    await updateDoc(sheetRef, { hp: newHP });

    this.playerSheets[playerId] = { ...sheet, hp: newHP };
    this.renderPlayerSheets();
    this.syncPlayerToken(playerId);

    SoundManager.playHpChange(sheet.hp || 0, newHP, sheet.hpMax);
  },

  async adjustPlayerHPMax(playerId, delta) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const sheetRef = doc(db, 'sheets', code, 'players', playerId);
    const sheet = this.playerSheets[playerId];

    if (!sheet) return;

    const newMax = Math.max(1, (sheet.hpMax || 20) + delta);

    // A vida atual nunca fica acima da máxima (a regra do Firestore exige)
    const hp = Math.min(sheet.hp ?? newMax, newMax);
    this._ownEdits[playerId] = Date.now(); // foi o mestre: não entra no registro
    await updateDoc(sheetRef, { hpMax: newMax, hp });

    this.playerSheets[playerId] = { ...sheet, hpMax: newMax, hp };
    this.renderPlayerSheets();
    this.syncPlayerToken(playerId);
  },

  async setPlayerHPMax(playerId, value) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const sheetRef = doc(db, 'sheets', code, 'players', playerId);
    const sheet = this.playerSheets[playerId];

    if (!sheet) return;

    const newMax = Math.max(1, parseInt(value) || 20);

    // A vida atual nunca fica acima da máxima (a regra do Firestore exige)
    const hp = Math.min(sheet.hp ?? newMax, newMax);
    this._ownEdits[playerId] = Date.now(); // foi o mestre: não entra no registro
    await updateDoc(sheetRef, { hpMax: newMax, hp });

    this.playerSheets[playerId] = { ...sheet, hpMax: newMax, hp };
    this.renderPlayerSheets();
    this.syncPlayerToken(playerId);
  },

  showStatusModal(playerId) {
    const sheet = this.playerSheets[playerId];
    if (!sheet) return;
    openConditionsModal({
      title: sheet.name || 'Jogador',
      entity: sheet,
      inBattle: !!BattleSystem.battleState?.active,
      onChange: (list) => this.setPlayerConditions(playerId, list)
    });
  },

  closeModal(el) {
    el?.closest('.modal-overlay-npc')?.remove();
    SoundManager.playModalClose();
  },

  // Condições da ficha: lista com duração em `conditions` e os nomes em `status`
  async setPlayerConditions(playerId, list) {
    const code = RoomSystem.currentRoomCode;
    const sheet = this.playerSheets[playerId];
    if (!code || !sheet) return;
    const fields = { conditions: list, status: statusNames(list) };
    this.playerSheets[playerId] = { ...sheet, ...fields };
    this.renderPlayerSheets();
    this.syncPlayerToken(playerId);
    await updateDoc(doc(db, 'sheets', code, 'players', playerId), fields);
  },

  async togglePlayerStatus(playerId, statusName, add) {
    const sheet = this.playerSheets[playerId];
    if (!sheet) return;
    const list = conditionsOf(sheet).filter(c => c.name !== statusName);
    await this.setPlayerConditions(playerId, add ? [...list, { name: statusName, rounds: null }] : list);
  },

  // Nova rodada: desconta a duração das condições de fichas e NPCs.
  // O marcador conditionsRound evita descontar duas vezes a mesma rodada
  // (por exemplo, com o mestre em duas abas ou depois de recarregar).
  async tickConditionsForRound(round) {
    const code = RoomSystem.currentRoomCode;
    if (!code || !round) return;
    const markRef = ref(rtdb, `rooms/${code}/conditionsRound`);
    const done = await new Promise(res => onValue(markRef, s => res(s.val() || 0), { onlyOnce: true }));
    if (done >= round) return;
    await set(markRef, round);

    const ended = [];
    for (const [id, sheet] of Object.entries(this.playerSheets)) {
      const r = tickConditions(conditionsOf(sheet));
      if (!r.changed) continue;
      r.expired.forEach(n => ended.push(`${n} em ${sheet.name || 'jogador'}`));
      await this.setPlayerConditions(id, r.list);
    }
    for (const npc of Object.values(this.npcCards || {})) {
      const r = tickConditions(conditionsOf(npc));
      if (!r.changed) continue;
      r.expired.forEach(n => ended.push(`${n} em ${npc.name}`));
      await this._setNpcConditions(npc.id, r.list);
    }
    if (ended.length) ChatSystem.sendMessage(`⏳ Rodada ${round}: acabou ${ended.join(', ')}.`, 'system').catch(() => {});
  },

  // ── NPC SYSTEM (reescrito do zero) ────────────────────

  _npcCreating: false,  // flag de delay para evitar criação dupla

  openNpcModal(type) {
    // Remove qualquer modal aberto
    document.querySelectorAll('.modal-overlay-npc').forEach(el => el.remove());
    SoundManager.playModalOpen();

    const COLORS = { hostile: '#c0394f', neutral: '#d08a2c', friendly: '#4f9f5f' };
    const LABELS = { hostile: 'Hostil',  neutral: 'Neutro',  friendly: 'Amigável' };
    const color  = COLORS[type] || '#8a7f9a';
    const label  = LABELS[type] || 'NPC';

    const modal = document.createElement('div');
    modal.className = 'modal-overlay-npc';
    modal.style.cssText = [
      'position:fixed', 'inset:0', 'background:rgba(0,0,0,0.75)',
      'display:flex', 'align-items:center', 'justify-content:center', 'z-index:9999'
    ].join(';');

    modal.innerHTML = `
      <div class="npc-modal-box" style="padding:12px;min-width:min(300px, 92vw);max-width:380px;width:90%;">
        <h3 style="color:${color};margin:0 0 16px;font-family:var(--font-ui);
                   font-size:1rem;letter-spacing:2px;">+ NPC ${label}</h3>

        <label style="display:block;margin-bottom:4px;font-size:0.8rem;color:#b8a888;">Nome</label>
        <input id="_npcName" type="text" placeholder="Nome do NPC" autofocus
          style="width:100%;background:#141226;border:1px solid #8f7a3f;color:#e8d8b0;
                 padding:8px;border-radius:2px;margin-bottom:12px;box-sizing:border-box;">

        <div style="display:flex;gap:8px;margin-bottom:16px;">
          <div style="flex:1;">
            <label style="display:block;margin-bottom:4px;font-size:0.8rem;color:#b8a888;">HP</label>
            <input id="_npcHp" type="number" value="20" min="1"
              style="width:100%;background:#141226;border:1px solid #8f7a3f;color:#e8d8b0;
                     padding:8px;border-radius:2px;box-sizing:border-box;">
          </div>
          <div style="flex:1;">
            <label style="display:block;margin-bottom:4px;font-size:0.8rem;color:#b8a888;">HP Máx</label>
            <input id="_npcHpMax" type="number" value="20" min="1"
              style="width:100%;background:#141226;border:1px solid #8f7a3f;color:#e8d8b0;
                     padding:8px;border-radius:2px;box-sizing:border-box;">
          </div>
          <div style="flex:1;">
            <label style="display:block;margin-bottom:4px;font-size:0.8rem;color:#b8a888;" title="Classe de armadura: o ataque precisa empatar ou passar">CA</label>
            <input id="_npcAc" type="number" value="12" min="0" max="40"
              style="width:100%;background:#141226;border:1px solid #8f7a3f;color:#e8d8b0;
                     padding:8px;border-radius:2px;box-sizing:border-box;">
          </div>
        </div>

        <label style="display:block;margin-bottom:4px;font-size:0.8rem;color:#b8a888;">Retrato</label>
        <div class="portrait-picker" id="_npcPortraits">
          <button type="button" class="portrait-option selected" data-src="" data-label="" title="Sem retrato"
            style="color:#b8a888;font-size:0.65rem;">—</button>
          ${PIECE_GROUPS.map(g => `<span class="portrait-group">${escapeHtml(g.label)}</span>`
            + piecesInGroup(g.id).map(p => `<button type="button" class="portrait-option" data-src="${p.src}" data-label="${escapeHtml(p.label)}" data-piece="${p.id}" title="${escapeHtml(p.label)}"><img src="${p.card}" alt="${escapeHtml(p.label)}" loading="lazy"></button>`).join(''))
            .join('')}
        </div>

        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button id="_npcCancel" class="btn btn-sm btn-secondary">
            Cancelar
          </button>
          <button id="_npcConfirm" class="btn btn-sm ${({ hostile: 'btn-danger', neutral: 'btn-warning', friendly: 'btn-success' })[type] || 'btn-primary'}">
            Criar NPC
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('#_npcName').focus();

    // fechar ao clicar fora
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });

    modal.querySelector('#_npcCancel').addEventListener('click', () => { modal.remove(); SoundManager.playModalClose(); });

    modal.querySelector('#_npcConfirm').addEventListener('click', () => {
      if (this._npcCreating) return;  // guard contra duplo clique

      const picked = modal.querySelector('.portrait-option.selected');
      const imageUrl = picked?.dataset.src || null;
      const name  = modal.querySelector('#_npcName').value.trim() || picked?.dataset.label || 'NPC';
      const hp    = Math.max(1, parseInt(modal.querySelector('#_npcHp').value)    || 20);
      const hpMax = Math.max(1, parseInt(modal.querySelector('#_npcHpMax').value) || 20);
      const ac    = parseInt(modal.querySelector('#_npcAc').value, 10);

      modal.remove();
      const piece = pieceById(picked?.dataset.piece);
      this._createNpc(type, name, hp, hpMax, imageUrl, {
        ...(piece ? { size: piece.size } : {}),
        ...(Number.isFinite(ac) ? { ac: Math.max(0, Math.min(40, ac)) } : {})
      });
    });

    modal.querySelectorAll('.portrait-option').forEach(opt => {
      opt.addEventListener('click', () => {
        modal.querySelectorAll('.portrait-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        // Peça com ficha pronta: já preenche vida e CA (o mestre pode mudar)
        const sheet = npcSheetFor(opt.dataset.piece);
        if (sheet) {
          modal.querySelector('#_npcHp').value = sheet.hpMax;
          modal.querySelector('#_npcHpMax').value = sheet.hpMax;
          if (sheet.ac != null) modal.querySelector('#_npcAc').value = sheet.ac;
        }
      });
    });

    // Enter no campo nome confirma
    modal.querySelector('#_npcName').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') modal.querySelector('#_npcConfirm').click();
    });
  },

  // extra: campos vindos do bestiário (ac, initMod, notes, modelId)
  async _createNpc(type, name, hp, hpMax, imageUrl = null, extra = {}) {
    // Evita criar duas vezes com clique duplo
    if (this._npcCreating) return null;
    this._npcCreating = true;

    const COLORS  = { hostile: '#c0394f', neutral: '#d08a2c', friendly: '#4f9f5f' };
    const TYPEKEY = { hostile: 'enemy',   neutral: 'npc',     friendly: 'friendly' };

    if (!this.npcCards) this.npcCards = {};

    const npc = {
      id:        `npc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      hp,
      hpMax,
      initMod:  0,
      status:    '—',
      alignment: type,
      type:      TYPEKEY[type] || 'npc',
      color:     COLORS[type]  || '#8a7f9a',
      imageUrl,
      ...extra
    };

    try {
      await set(ref(rtdb, `rooms/${RoomSystem.currentRoomCode}/npcs/${npc.id}`), npc);
      SoundManager.playNotification();
      return npc;
    } finally {
      this._npcCreating = false;
    }
  },

  // Peça da caixa: objeto vira só peça; personagem ganha card em cena
  // (a vida fica no card, como os outros NPCs), já com a ficha pronta
  // (js/npc-sheets.js), e cai no tabuleiro no tamanho certo.
  async placeKitPiece(piece, at = {}) {
    const p = pieceById(piece?.id) || pieceBySrc(piece?.src)
      || { id: null, label: piece?.label || 'Peça', src: piece?.src, size: 1, align: piece?.group === 'enemies' ? 'hostile' : 'neutral', object: piece?.group === 'objects' };
    if (p.object) {
      await MapSystem.addToken({
        name: p.label, type: TokenTypes.OBJECT, hp: 0, hpMax: 0,
        imageUrl: p.src, color: '#8a7f9a', size: p.size || 1, ...at
      });
      SoundManager.playTokenPlace();
      return;
    }
    const sheet = npcSheetFor(p.id);
    const legacyHp = this.npcTemplates.find(t => p.label.toLowerCase().startsWith(t.name.toLowerCase()))?.hp;
    const hp = sheet?.hpMax || legacyHp || 10;
    const { hpMax: _h, ...extra } = sheet || {};
    const npc = await this._createNpc(p.align || 'neutral', p.label, hp, hp, p.src, { ...extra, size: p.size || 1 });
    if (npc) await this.placeNpc(npc, at);
  },

  // Uma peça a mais do NPC no tabuleiro (pode haver várias do mesmo card)
  async placeNpc(npc, at = {}) {
    await MapSystem.addToken({
      name: npc.name,
      type: npc.type,
      hp: npc.hp,
      hpMax: npc.hpMax,
      color: npc.color,
      imageUrl: npc.imageUrl || null,
      npcCardId: npc.id,
      ...(npc.size ? { size: npc.size } : {}),
      status: npc.status || '—',
      conditions: conditionsOf(npc),
      ...at
    });
    SoundManager.playTokenPlace();
  },

  _renderNpcCard(npc) {
    const container = document.getElementById('npcCardsContainer');
    if (!container) return;

    const COLORS  = { hostile: '#c0394f', neutral: '#d08a2c', friendly: '#4f9f5f' };
    const LABELS  = { hostile: 'Hostil',  neutral: 'Neutro',  friendly: 'Amigável' };

    const color  = COLORS[npc.alignment]  || npc.color || '#8a7f9a';
    const label  = LABELS[npc.alignment]  || 'NPC';
    const hpPct  = Math.max(0, Math.min(100, (npc.hp / npc.hpMax) * 100));

    // Re-render no mesmo lugar (a ordem dos cards não muda)
    const previousCard = document.getElementById(`npc-card-${npc.id}`);

    const card = document.createElement('div');
    card.id        = `npc-card-${npc.id}`;
    card.draggable = true;
    card.style.cssText = `
      width:150px;background:#25243f;border:2px solid ${color};border-radius:2px;
      padding:10px;position:relative;flex-shrink:0;cursor:grab;user-select:none;
    `;

    card.innerHTML = `
      <!-- botão remover -->
      <button data-action="remove" class="icon-btn" title="Remover" style="position:absolute;top:2px;right:2px;">✕</button>
      <button data-action="save-model" class="icon-btn npc-save-model" title="Guardar no bestiário" aria-label="Guardar ${escapeHtml(npc.name)} no bestiário" style="position:absolute;top:2px;right:22px;">★</button>

      ${npc.imageUrl ? `<img class="npc-card-portrait" src="${escapeHtml(cardSrc(safeImageUrl(npc.imageUrl)))}" alt="" style="color:${color};">` : ''}

      <!-- nome -->
      <div style="font-family:var(--font-ui);font-size:0.72rem;color:${color};
                  margin-bottom:5px;padding-right:38px;white-space:nowrap;
                  overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(npc.name)}">
        ${escapeHtml(npc.name)}
      </div>

      <!-- badge tipo -->
      <span style="font-size:0.7rem;background:${color}22;border:1px solid ${color};
                   color:${color};padding:1px 5px;border-radius:2px;
                   font-family:var(--font-ui);letter-spacing:1px;">${label}</span>
      ${npc.ac != null ? `<span class="npc-card-ac" title="Classe de armadura">CA ${escapeHtml(String(npc.ac))}</span>` : ''}
      ${npc.actions?.length ? `<span class="npc-card-defs">Ações: ${escapeHtml(normalizeNpcActions(npc.actions).map(a => a.name).join(', '))}</span>` : ''}
      ${defensesSummary(npc) ? `<span class="npc-card-defs">${escapeHtml(defensesSummary(npc))}</span>` : ''}
      ${npc.notes ? `<details class="npc-card-notes"><summary>Notas</summary><p>${escapeHtml(npc.notes)}</p></details>` : ''}

      <!-- controles HP -->
      <div style="margin-top:8px;">
        <div style="display:flex;align-items:center;gap:3px;margin-bottom:4px;">
          <button data-action="hp-minus" class="btn btn-xs btn-danger">−</button>
          <input data-action="hp-input" type="number"
            value="${npc.hp}" min="0" max="${npc.hpMax}"
            style="width:44px;text-align:center;background:#141226;border:1px solid #8f7a3f;
                   color:#e8d8b0;border-radius:2px;padding:2px;font-size:0.75rem;">
          <span data-action="hpmax-display" style="color:#8a7f9a;font-size:0.7rem;flex-shrink:0;">/${npc.hpMax}</span>
          ${npc.tempHp ? `<span class="temp-hp" title="Escudo (vida temporária)">🛡️${npc.tempHp}</span>` : ''}
          <button data-action="hp-plus" class="btn btn-xs btn-success">+</button>
        </div>
        <!-- barra HP -->
        <div class="pixel-bar pixel-bar-sm">
          <div data-action="hp-bar" class="pixel-bar-fill${hpPct <= 25 ? ' warn' : ''}" style="--pct:${hpPct}"></div>
        </div>
      </div>

      <!-- HP Max -->
      <div style="display:flex;align-items:center;gap:3px;margin-top:6px;">
        <label style="font-size:0.7rem;color:#8f7a3f;">HP Max:</label>
        <button data-action="hpmax-minus" class="btn btn-xs btn-secondary">−</button>
        <input data-action="hpmax-input" type="number"
          value="${npc.hpMax}" min="1"
          style="width:44px;text-align:center;background:#141226;border:1px solid #8f7a3f;
                 color:#e8d8b0;border-radius:2px;padding:2px;font-size:0.65rem;">
        <button data-action="hpmax-plus" class="btn btn-xs btn-secondary">+</button>
      </div>

      <!-- Init Mod -->
      <div style="display:flex;align-items:center;gap:3px;margin-top:4px;">
        <label style="font-size:0.7rem;color:#c9a84c;">Init:</label>
        <button data-action="initmod-minus" class="btn btn-xs btn-secondary">−</button>
        <input data-action="initmod-input" type="number"
          value="${npc.initMod || 0}"
          style="width:36px;text-align:center;background:#141226;border:1px solid #8f7a3f;
                 color:#c9a84c;border-radius:2px;padding:2px;font-size:0.65rem;">
        <button data-action="initmod-plus" class="btn btn-xs btn-secondary">+</button>
      </div>

      <!-- condições -->
      <div class="npc-card-conds">${conditionBadgesHtml(npc)}</div>
      <button data-action="conditions" class="btn btn-xs btn-secondary" style="width:100%;margin-top:6px;">Condições</button>
      <button data-action="defenses" class="btn btn-xs btn-secondary" style="width:100%;margin-top:4px;" title="CA, testes de resistência e tipos de dano">Defesas</button>

      <!-- add to map -->
      <button data-action="map" class="btn btn-sm btn-primary" style="width:100%;margin-top:6px;">Adicionar ao Mapa
      </button>
    `;

    // ── event delegation ──────────────────────────────
    card.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (!action) return;
      if (action === 'remove')        this._removeNpc(npc.id);
      if (action === 'hp-minus')      this._adjustNpcHP(npc.id, -1);
      if (action === 'hp-plus')       this._adjustNpcHP(npc.id, +1);
      if (action === 'hpmax-minus')   this._adjustNpcHPMax(npc.id, -1);
      if (action === 'hpmax-plus')    this._adjustNpcHPMax(npc.id, +1);
      if (action === 'initmod-minus') this._adjustNpcInitMod(npc.id, -1);
      if (action === 'initmod-plus')  this._adjustNpcInitMod(npc.id, +1);
      if (action === 'map')           this.dragNpcToMap(npc.id);
      if (action === 'conditions')    this.showNpcConditions(npc.id);
      if (action === 'defenses')      this.showNpcDefenses(npc.id);
      if (action === 'save-model')    document.dispatchEvent(new CustomEvent('mesa:bestiary-save', { detail: this.npcCards?.[npc.id] || npc }));
    });

    card.querySelector('[data-action="hp-input"]').addEventListener('change', (e) => {
      this._setNpcHP(npc.id, e.target.value);
    });

    card.querySelector('[data-action="hpmax-input"]').addEventListener('change', (e) => {
      this._setNpcHPMax(npc.id, e.target.value);
    });

    card.querySelector('[data-action="initmod-input"]').addEventListener('change', (e) => {
      this._setNpcInitMod(npc.id, e.target.value);
    });


    // drag para o mapa
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('npcCard', JSON.stringify(npc));
      e.dataTransfer.effectAllowed = 'copy';
    });

    if (previousCard) previousCard.replaceWith(card);
    else container.appendChild(card);
  },

  // Dano, cura e derrota de NPC
  _npcHpSound(npc, oldHp) {
    if (npc.hp === oldHp) return;
    if (npc.hp <= 0 && oldHp > 0) SoundManager.playDeath(npc.type === 'enemy' ? 'enemy' : 'monster');
    else if (npc.hp > oldHp) SoundManager.play('magia/cura', { volume: 0.7 });
    else SoundManager.play('combate/impacto');
  },

  // Todas as alterações gravam o NPC salvo; a escuta (subscribeToNpcs)
  // redesenha o card, toca o som e espelha nas peças.
  _adjustNpcHP(npcId, delta) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    this._saveNpc(npcId, { hp: Math.max(0, Math.min(npc.hpMax, npc.hp + delta)) });
  },

  _adjustNpcHPMax(npcId, delta) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    const hpMax = Math.max(1, npc.hpMax + delta);
    this._saveNpc(npcId, { hpMax, hp: Math.min(npc.hp, hpMax) });
  },

  _setNpcHPMax(npcId, value) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    const hpMax = Math.max(1, parseInt(value) || 1);
    this._saveNpc(npcId, { hpMax, hp: Math.min(npc.hp, hpMax) });
  },

  _setNpcHP(npcId, value) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    this._saveNpc(npcId, { hp: Math.max(0, Math.min(npc.hpMax, parseInt(value) || 0)) });
  },

  _setNpcStatus(npcId, status) {
    return this._setNpcConditions(npcId, status && status !== '—' ? [{ name: status, rounds: null }] : []);
  },

  _setNpcConditions(npcId, list) {
    const names = statusNames(list);
    return this._saveNpc(npcId, { conditions: list, status: names.join(', ') || '—' });
  },

  showNpcConditions(npcId) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    openConditionsModal({
      title: npc.name,
      entity: npc,
      inBattle: !!BattleSystem.battleState?.active,
      onChange: (list) => this._setNpcConditions(npcId, list)
    });
  },

  // ── O mestre age com as peças dele ────────────────────

  // Menu de uma peça: dano, cura, escudo, status ou editar.
  // actorNpcId: quem age (na vez de um NPC, já vem escolhido).
  async actOn(token, actorNpcId = '') {
    if (!token) return;
    if (token.type === TokenTypes.OBJECT || !(token.hpMax > 0)) return MapSystem.showTokenEditor(token);
    const source = Vitals.sourceOf(token);
    const card = source.kind === 'npc' ? this.npcCards?.[source.id] : null;
    const sheet = source.kind === 'player' ? this.playerSheets?.[source.id] : null;
    const target = { ...token, ...(card ? { hp: card.hp, hpMax: card.hpMax, tempHp: card.tempHp || 0 } : {}),
      ...(sheet ? { hp: sheet.hp, hpMax: sheet.hpMax, tempHp: sheet.tempHp || 0 } : {}) };
    if (!actorNpcId && CombatSystem.inTurns) actorNpcId = MapSystem.tokens?.[CombatSystem.state.turn]?.npcCardId || '';
    const actors = Object.values(this.npcCards || {})
      .map(n => ({ id: n.id, name: n.name, actions: normalizeNpcActions(n.actions) }));
    await openMasterAction({
      target, actors, actorId: actorNpcId,
      canStatus: source.kind !== 'token',
      onAct: (o) => BattleSystem.masterAct(o),
      onStatus: () => (source.kind === 'player' ? this.showStatusModal(source.id) : this.showNpcConditions(source.id)),
      onEdit: () => MapSystem.showTokenEditor(token),
      onSaveAction: (npcId, action) => this._saveNpc(npcId, { actions: upsertNpcAction(this.npcCards?.[npcId]?.actions, action) })
    });
  },

  // "Agir com X" na vez do NPC: primeiro o alvo, depois o menu
  async actAs(tokenId) {
    const actor = MapSystem.tokens?.[tokenId];
    const order = { player: 0, friendly: 1, npc: 2, enemy: 3 };
    const candidates = Object.values(MapSystem.tokens || {})
      .filter(t => t?.name && t.id !== tokenId && t.type !== TokenTypes.OBJECT && t.hpMax > 0)
      .sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9) || a.name.localeCompare(b.name, 'pt-BR'));
    const target = await pickTarget({ title: `${actor?.name || 'NPC'}: em quem?`, candidates });
    if (target) await this.actOn(target, actor?.npcCardId || '');
  },

  // CA, bônus de resistência e resistências/imunidades/vulnerabilidades
  async showNpcDefenses(npcId) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    const defenses = await openDefensesModal({ title: npc.name, defenses: npc });
    if (!defenses) return;
    await this._saveNpc(npcId, defenses);
  },

  _adjustNpcInitMod(npcId, delta) {
    const npc = this.npcCards?.[npcId];
    if (!npc) return;
    this._saveNpc(npcId, { initMod: (npc.initMod || 0) + delta });
  },

  _setNpcInitMod(npcId, value) {
    if (!this.npcCards?.[npcId]) return;
    this._saveNpc(npcId, { initMod: parseInt(value) || 0 });
  },

  async _removeNpc(npcId) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;
    SoundManager.playTokenRemove();
    this._syncNpcToken(npcId, null, true);
    await remove(ref(rtdb, `rooms/${code}/npcs/${npcId}`));
  },

  // Espelha o NPC em todas as suas peças (pode haver mais de uma)
  _syncNpcToken(npcId, fields, removeTokens = false) {
    try {
      Object.values(MapSystem.tokens || {})
        .filter(t => t && t.npcCardId === npcId)
        .forEach(token => {
          if (removeTokens) return MapSystem.removeToken(token.id);
          const changes = Object.fromEntries(
            Object.entries(fields || {}).filter(([k, v]) => v !== undefined && JSON.stringify(token[k]) !== JSON.stringify(v))
          );
          if (Object.keys(changes).length) MapSystem.updateToken(token.id, changes);
        });
    } catch (e) {
      console.warn('MasterSystem: falha ao espelhar NPC na peça', e);
    }
  },

  // aliases públicos para onclick inline legado (caso existam)
  adjustNpcHP(id, d)  { this._adjustNpcHP(id, d); },
  setNpcHP(id, v)     { this._setNpcHP(id, v); },
  setNpcStatus(id, s) { this._setNpcStatus(id, s); },
  removeNpc(id)       { this._removeNpc(id); },

  async handleMapDrop(e) {
    e.preventDefault();
    // O centro da peça cai onde foi solta (peça grande ocupa mais casas)
    const at = MapSystem.pointFromEvent(e);

    const npcCardData = e.dataTransfer.getData('npcCard');
    if (npcCardData) {
      const dragged = JSON.parse(npcCardData);
      const npc = this.npcCards?.[dragged.id] || dragged; // vida mais recente
      await this.placeNpc(npc, MapSystem.pointFromEvent(e, npc.size || pieceBySrc(npc.imageUrl)?.size || 1));
      return;
    }

    const kitData = e.dataTransfer.getData('kitPiece');
    if (kitData) {
      const piece = JSON.parse(kitData);
      await this.placeKitPiece(piece, MapSystem.pointFromEvent(e, pieceById(piece.id)?.size || 1));
      return;
    }

    const playerCardData = e.dataTransfer.getData('playerCard');
    if (playerCardData) {
      const p = JSON.parse(playerCardData);
      await MapSystem.addToken({
        name: p.name,
        type: 'player',
        hp: p.hp,
        hpMax: p.hpMax,
        avatarUrl: p.avatarUrl,
        className: p.className || '',
        color: '#c9a84c',
        ownerId: p.playerId,
        ...at
      });
      SoundManager.playTokenPlace();
      return;
    }
  },

  async endSession() {
    if (!confirm('Tem certeza que deseja encerrar a sessão?')) return;

    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const roomRef = doc(db, 'rooms', code);
    await updateDoc(roomRef, { status: 'closed' });

    await RoomSystem.leaveRoom(code);
    window.location.href = 'index.html';
  },

  cleanup() {
    this.listeners.forEach(({ listener }) => {
      listener();
    });
    this.listeners = [];
    this.playerSheets = {};
  }
};

window.MasterSystem = MasterSystem;
export default MasterSystem;