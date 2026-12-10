// Livro do mestre: a coluna da esquerda da mesa do mestre, em abas.
//
//   Mapa      mapas prontos do kit + "meus mapas" (users/{uid}/maps) + música da mesa
//   Peças     caixa do kit de arte (arrastar para o tabuleiro) + peças em jogo
//   Bestiário modelos de NPC guardados na conta (users/{uid}/bestiary)
//   Cena      título, narração e imagem que os jogadores veem (rooms/{sala}/scene)
//   Notas     notas privadas por mesa (users/{uid}/notes/{sala})
//   Regras    condições do SRD 5.2.1 com a atribuição da licença CC-BY-4.0

import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, onValue, set, remove } from 'firebase/database';
import { db, rtdb } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';
import { MapSystem } from './map.js';
import { MasterSystem } from './master.js';
import { SoundManager } from './sounds.js';
import { PresetMaps, MAP_GROUPS } from './assets.js';
import { PIECE_GROUPS, piecesInGroup, searchPieces, cardSrc } from './pieces.js';
import { GRID_X, CELL } from './board-grid.js';
import { SRD_ATTRIBUTION, SRD_CHANGES, searchConditions } from './conditions.js';
import { escapeHtml, safeImageUrl } from './utils.js';
import { ALIGN_LABEL, modelFromNpc } from './bestiary.js';
import { MusicRoom } from './music-room.js';
import { TRACKS, TRACK_BY_ID } from './music-tracks.js';

const TAB_KEY = 'mesa-rpg-livro-aba';
const MAX_MAPS = 30;

const userCol = (name) => collection(db, 'users', AuthSystem.currentUser.uid, name);
const userDoc = (name, id) => doc(db, 'users', AuthSystem.currentUser.uid, name, id);
const storage = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } }
};
// form.name e form.title são propriedades do próprio <form>: use os campos pelo nome
const field = (form, n) => form.elements.namedItem(n);
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'modelo';

export const MasterBook = {
  root: null,
  bestiary: [],
  editing: null,
  myMaps: [],
  tokens: {},

  mount(root) {
    this.root = root;
    this._mountTabs();
    this._mountMaps();
    this._mountMusic();
    this._mountKit();
    this._mountBestiary();
    this._mountScene();
    this._mountNotes();
    this._mountRules();
  },

  // ---------- Abas ----------
  _mountTabs() {
    const tabs = [...this.root.querySelectorAll('[data-book]')];
    const show = (name) => {
      tabs.forEach(t => {
        const on = t.dataset.book === name;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      this.root.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== name));
      storage.set(TAB_KEY, name);
    };
    tabs.forEach(t => t.addEventListener('click', () => { show(t.dataset.book); SoundManager.playButtonClick(); }));
    const saved = storage.get(TAB_KEY);
    show(tabs.some(t => t.dataset.book === saved) ? saved : 'mapa');
    this.showTab = show;
  },

  // ---------- Mapa ----------
  _mountMaps() {
    const preset = this.root.querySelector('#presetMaps');
    // Mapas por grupo; o grupo do mapa em uso abre sozinho
    const groups = MAP_GROUPS.map(g => ({ ...g, maps: PresetMaps.filter(m => m.group === g.id) }));
    const loose = PresetMaps.filter(m => !MAP_GROUPS.some(g => g.id === m.group));
    if (loose.length) groups.push({ id: 'outros', label: 'Outros', maps: loose });
    preset.innerHTML = groups.filter(g => g.maps.length).map((g, i) => `
      <details class="book-group" data-map-group="${g.id}"${i === 0 ? ' open' : ''}>
        <summary>${escapeHtml(g.label)} <span class="text-muted">${g.maps.length}</span></summary>
        <div class="book-maps">${g.maps.map(m => this._mapButton(m.src, m.label, null, TRACK_BY_ID[m.music]?.name)).join('')}</div>
      </details>`).join('');
    this.root.querySelector('[data-pane="mapa"]').addEventListener('click', async (e) => {
      const del = e.target.closest('[data-map-del]');
      if (del) { e.stopPropagation(); await this.forgetMap(del.dataset.mapDel); return; }
      const btn = e.target.closest('[data-map]');
      if (!btn) return;
      await MapSystem.setMapImageUrl(btn.dataset.map);
      SoundManager.playMapLoad();
    });
    this._loadMyMaps();
  },

  _mapButton(src, label, id = null, music = null) {
    const title = `Usar ${label}${music ? ` (música: ${music})` : ''}`;
    return `<div class="book-map">
      <button type="button" class="book-map-pick" data-map="${escapeHtml(src)}" title="${escapeHtml(title)}">
        <img src="${escapeHtml(src)}" alt="" loading="lazy"><span>${escapeHtml(label)}</span>
      </button>
      ${id ? `<button type="button" class="icon-btn book-map-del" data-map-del="${escapeHtml(id)}" title="Esquecer ${escapeHtml(label)}" aria-label="Esquecer ${escapeHtml(label)}">✕</button>` : ''}
    </div>`;
  },

  async _loadMyMaps() {
    const box = this.root.querySelector('#myMaps');
    try {
      const snap = await getDocs(userCol('maps'));
      this.myMaps = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .filter(m => safeImageUrl(m.url))
        .sort((a, b) => (b.addedAt?.seconds || b.addedAt || 0) - (a.addedAt?.seconds || a.addedAt || 0));
    } catch (err) {
      console.warn('Livro: não foi possível ler seus mapas', err);
      this.myMaps = [];
    }
    box.innerHTML = this.myMaps.length
      ? this.myMaps.map(m => this._mapButton(m.url, m.name || 'Mapa', m.id)).join('')
      : '<p class="text-muted book-empty">Nenhum ainda.</p>';
  },

  async rememberMap(url, fileName = '') {
    if (!safeImageUrl(url) || !url.startsWith('https://')) return;
    if (this.myMaps.some(m => m.url === url)) return;
    if (this.myMaps.length >= MAX_MAPS) {
      await deleteDoc(userDoc('maps', this.myMaps[this.myMaps.length - 1].id));
    }
    const name = String(fileName).replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Mapa';
    await setDoc(userDoc('maps', `m_${Date.now()}`), { url, name, addedAt: Date.now() });
    await this._loadMyMaps();
  },

  async forgetMap(id) {
    await deleteDoc(userDoc('maps', id));
    await this._loadMyMaps();
  },

  // ---------- Música ----------
  _mountMusic() {
    const select = this.root.querySelector('#musicMode');
    const battle = this.root.querySelector('#musicBattle');
    const now = this.root.querySelector('#musicNow');
    if (!select) return;
    select.innerHTML = '<option value="auto">Automática (pelo mapa)</option>'
      + `<optgroup label="Sempre esta">${TRACKS.map(t => `<option value="fixed:${t.id}" title="${escapeHtml(t.name)}">${escapeHtml(t.mood)}</option>`).join('')}</optgroup>`
      + '<option value="off">Silêncio</option>';
    select.addEventListener('change', () => {
      const [mode, id] = select.value.split(':');
      MusicRoom.setMode(mode, id || null);
      SoundManager.playButtonClick();
    });
    battle.addEventListener('change', () => MusicRoom.setBattleMusic(battle.checked));
    MusicRoom.onChange((state) => {
      const { mode, fixed, battle: onBattle } = MusicRoom.settings;
      select.value = mode === 'fixed' && fixed ? `fixed:${fixed}` : mode;
      battle.checked = onBattle;
      battle.disabled = mode !== 'auto';
      const t = state?.track && TRACK_BY_ID[state.track];
      now.textContent = t ? `Tocando: ${t.name} (${t.mood}).`
        : mode === 'auto' && MusicRoom.mapUrl ? 'Este mapa não tem música própria: escolha uma em "Sempre esta".'
        : 'Sem música agora.';
    });
  },

  // ---------- Peças ----------
  _mountKit() {
    const box = this.root.querySelector('#kitBox');
    const search = this.root.querySelector('#kitSearch');
    const pieceBtn = (p) => `
          <button type="button" class="kit-piece${p.size > 1 ? ' is-big' : ''}" draggable="true"
            data-kit='${escapeHtml(JSON.stringify({ id: p.id }))}'
            title="${escapeHtml(p.label)}${p.size > 1 ? ` (${p.size}×${p.size} casas)` : ''}">
            <img src="${p.card}" alt="" draggable="false" loading="lazy"><span>${escapeHtml(p.label)}</span>
            ${p.size > 1 ? `<b class="kit-size" aria-hidden="true">${p.size}×${p.size}</b>` : ''}
          </button>`;
    const render = () => {
      const q = search?.value.trim();
      if (q) {
        const found = searchPieces(q);
        box.innerHTML = found.length
          ? `<div class="kit-grid">${found.map(pieceBtn).join('')}</div>`
          : '<p class="text-muted book-empty">Nenhuma peça com esse nome.</p>';
        return;
      }
      box.innerHTML = PIECE_GROUPS.map(g => {
        const list = piecesInGroup(g.id);
        return `<details class="book-group" data-kit-group="${g.id}">
          <summary>${escapeHtml(g.label)} <span class="text-muted">${list.length}</span></summary>
          <div class="kit-grid">${list.map(pieceBtn).join('')}</div>
        </details>`;
      }).join('');
    };
    search?.addEventListener('input', render);
    render();

    box.addEventListener('dragstart', (e) => {
      const el = e.target.closest('[data-kit]');
      if (!el) return;
      e.dataTransfer.setData('kitPiece', el.dataset.kit);
      e.dataTransfer.effectAllowed = 'copy';
    });
    // Toque/clique: põe perto do centro do mapa (celular não tem arrastar-e-soltar nativo)
    box.addEventListener('click', (e) => {
      const el = e.target.closest('[data-kit]');
      if (!el) return;
      const jitter = () => Math.round((Math.random() - 0.5) * 4) * CELL;
      MasterSystem.placeKitPiece(JSON.parse(el.dataset.kit), { x: GRID_X + 9 * CELL + jitter(), y: 9 * CELL + jitter() });
    });

    // Lista "No tabuleiro": reage às peças (evento disparado pelo MapSystem)
    const list = this.root.querySelector('#tokensList');
    document.addEventListener('mesa:tokens', (e) => { this.tokens = e.detail || {}; this._renderTokens(); });
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-token-act]');
      if (!btn) return;
      const token = this.tokens[btn.dataset.id];
      if (!token) return;
      if (btn.dataset.tokenAct === 'hide') MapSystem.updateToken(token.id, { visible: token.visible === false });
      if (btn.dataset.tokenAct === 'remove') { MapSystem.removeToken(token.id); SoundManager.playTokenRemove(); }
    });
    this._renderTokens();
  },

  _renderTokens() {
    const list = this.root?.querySelector('#tokensList');
    if (!list) return;
    const tokens = Object.values(this.tokens || {}).filter(t => t && t.name);
    list.innerHTML = tokens.length ? tokens.map(t => {
      const hidden = t.visible === false;
      return `<li class="book-item${hidden ? ' is-hidden' : ''}" style="--accent:${escapeHtml(t.color || '#8a7f9a')}">
        <span class="book-item-name">${escapeHtml(t.name)}</span>
        ${t.hpMax > 0 ? `<span class="text-muted book-item-meta">${t.hp}/${t.hpMax}</span>` : ''}
        <button type="button" class="btn btn-xs btn-secondary" data-token-act="hide" data-id="${escapeHtml(t.id)}"
          aria-pressed="${hidden}" title="${hidden ? 'Os jogadores não veem' : 'Esconder dos jogadores'}">${hidden ? 'Oculta' : 'Visível'}</button>
        <button type="button" class="icon-btn" data-token-act="remove" data-id="${escapeHtml(t.id)}" aria-label="Tirar ${escapeHtml(t.name)} do tabuleiro">✕</button>
      </li>`;
    }).join('') : '<li class="text-muted book-empty">Tabuleiro vazio.</li>';
  },

  // ---------- Bestiário ----------
  _mountBestiary() {
    const list = this.root.querySelector('#bestiaryList');
    const search = this.root.querySelector('#bestiarySearch');
    search.addEventListener('input', () => this._renderBestiary());

    document.addEventListener('mesa:bestiary-save', (e) => this.saveModel(e.detail));

    list.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-model-act]');
      if (!btn) return;
      const model = this.bestiary.find(m => m.id === btn.dataset.id);
      if (!model) return;
      if (btn.dataset.modelAct === 'use') {
        const npc = await MasterSystem._createNpc(model.alignment, model.name, model.hpMax, model.hpMax, model.imageUrl, {
          initMod: model.initMod || 0, ...(model.ac != null ? { ac: model.ac } : {}),
          saveMod: model.saveMod || 0, resist: model.resist || [], immune: model.immune || [], vuln: model.vuln || [],
          actions: model.actions || [],
          ...(model.notes ? { notes: model.notes } : {}), modelId: model.id
        });
        if (npc) this._toast(`${model.name} entrou em cena.`);
      }
      if (btn.dataset.modelAct === 'edit') {
        this.editing = this.editing === model.id ? null : model.id;
        this._renderBestiary();
        list.querySelector('.book-model-form input')?.focus();
      }
      if (btn.dataset.modelAct === 'delete' && confirm(`Apagar "${model.name}" do bestiário?`)) {
        await deleteDoc(userDoc('bestiary', model.id));
        await this._loadBestiary();
      }
    });
    list.addEventListener('submit', async (e) => {
      const form = e.target.closest('.book-model-form');
      if (!form) return;
      e.preventDefault();
      const model = modelFromNpc({
        name: field(form, 'name').value.trim() || 'NPC', alignment: field(form, 'alignment').value, hpMax: field(form, 'hpMax').value,
        initMod: field(form, 'initMod').value, ac: field(form, 'ac').value === '' ? null : field(form, 'ac').value,
        imageUrl: this.bestiary.find(m => m.id === form.dataset.id)?.imageUrl, notes: field(form, 'notes').value,
        // As defesas não aparecem neste formulário: mantém as que já estavam salvas
        ...(({ saveMod, resist, immune, vuln, actions }) => ({ saveMod, resist, immune, vuln, actions }))(this.bestiary.find(m => m.id === form.dataset.id) || {})
      });
      await setDoc(userDoc('bestiary', form.dataset.id), { ...model, updatedAt: serverTimestamp() });
      this.editing = null;
      await this._loadBestiary();
      this._toast(`${model.name} salvo.`);
    });
    this._loadBestiary();
  },

  _modelForm(m) {
    return `<form class="book-model-form" data-id="${escapeHtml(m.id)}" autocomplete="off">
      <label>Nome <input class="input" name="name" maxlength="40" value="${escapeHtml(m.name)}" required></label>
      <label>Tipo <select class="input" name="alignment">
        ${Object.entries(ALIGN_LABEL).map(([k, l]) => `<option value="${k}"${m.alignment === k ? ' selected' : ''}>${l}</option>`).join('')}
      </select></label>
      <div class="book-form-row">
        <label>PV <input class="input" type="number" name="hpMax" min="1" max="9999" value="${m.hpMax}"></label>
        <label>CA <input class="input" type="number" name="ac" min="0" max="40" value="${m.ac ?? ''}"></label>
        <label>Init <input class="input" type="number" name="initMod" min="-10" max="20" value="${m.initMod || 0}"></label>
      </div>
      <label>Notas <textarea class="input" name="notes" maxlength="500" rows="3" placeholder="Ataques, táticas, fraquezas">${escapeHtml(m.notes || '')}</textarea></label>
      <button type="submit" class="btn btn-xs btn-primary">Salvar modelo</button>
    </form>`;
  },

  async _loadBestiary() {
    try {
      const snap = await getDocs(userCol('bestiary'));
      this.bestiary = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } catch (err) {
      console.warn('Livro: não foi possível ler o bestiário', err);
      this.bestiary = [];
    }
    this._renderBestiary();
  },

  _renderBestiary() {
    const list = this.root.querySelector('#bestiaryList');
    const q = this.root.querySelector('#bestiarySearch').value.trim().toLowerCase();
    const items = this.bestiary.filter(m => !q || m.name.toLowerCase().includes(q));
    list.innerHTML = items.length ? items.map(m => `
      <li class="book-item book-model" style="--accent:${m.alignment === 'hostile' ? '#c0394f' : m.alignment === 'friendly' ? '#4f9f5f' : '#d08a2c'}">
        ${m.imageUrl ? `<img class="book-model-img" src="${escapeHtml(cardSrc(safeImageUrl(m.imageUrl)))}" alt="">` : ''}
        <div class="book-model-info">
          <span class="book-item-name">${escapeHtml(m.name)}</span>
          <span class="text-muted book-item-meta">${ALIGN_LABEL[m.alignment] || 'NPC'} · ${m.hpMax} PV${m.ac != null ? ` · CA ${m.ac}` : ''}${m.initMod ? ` · Init ${m.initMod > 0 ? '+' : ''}${m.initMod}` : ''}</span>
          ${m.notes ? `<span class="book-model-notes">${escapeHtml(m.notes)}</span>` : ''}
        </div>
        <div class="book-model-actions">
          <button type="button" class="btn btn-xs btn-primary" data-model-act="use" data-id="${escapeHtml(m.id)}">Pôr em cena</button>
          <button type="button" class="btn btn-xs btn-secondary" data-model-act="edit" data-id="${escapeHtml(m.id)}" aria-expanded="${this.editing === m.id}">Editar</button>
          <button type="button" class="icon-btn" data-model-act="delete" data-id="${escapeHtml(m.id)}" aria-label="Apagar ${escapeHtml(m.name)}">✕</button>
        </div>
        ${this.editing === m.id ? this._modelForm(m) : ''}
      </li>`).join('')
      : `<li class="text-muted book-empty">${this.bestiary.length ? 'Nada encontrado.' : 'Vazio. Toque ★ num card em cena para guardar.'}</li>`;
  },

  // Guarda (ou atualiza, pelo nome) o NPC como modelo
  async saveModel(npc) {
    if (!npc) return;
    const model = modelFromNpc(npc);
    const existing = this.bestiary.find(m => m.name.toLowerCase() === model.name.toLowerCase());
    const id = existing?.id || `${slug(model.name)}_${Date.now().toString(36)}`;
    await setDoc(userDoc('bestiary', id), { ...model, updatedAt: serverTimestamp() });
    await this._loadBestiary();
    SoundManager.playNotification();
    this._toast(existing ? `${model.name} atualizado no bestiário.` : `${model.name} guardado no bestiário.`);
  },

  // ---------- Cena ----------
  _mountScene() {
    const form = this.root.querySelector('#sceneForm');
    const status = this.root.querySelector('#sceneStatus');
    PresetMaps.forEach(m => field(form, 'image').add(new Option(m.label, m.src)));
    const code = RoomSystem.currentRoomCode;
    const sceneRef = ref(rtdb, `rooms/${code}/scene`);

    onValue(sceneRef, (snap) => {
      const scene = snap.val();
      status.textContent = scene ? `À mostra: "${scene.title}".` : 'Nenhuma cena à mostra.';
      this.root.querySelector('[data-book="cena"]').classList.toggle('has-live', !!scene);
      if (scene && !form.dataset.loaded) {
        field(form, 'title').value = scene.title || '';
        field(form, 'text').value = scene.text || '';
        if (scene.imageUrl && ![...field(form, 'image').options].some(o => o.value === scene.imageUrl)) {
          field(form, 'image').add(new Option('Imagem atual', scene.imageUrl));
        }
        field(form, 'image').value = scene.imageUrl || '';
      }
      form.dataset.loaded = '1';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = field(form, 'title').value.trim().slice(0, 80);
      if (!title) return;
      await set(sceneRef, {
        title,
        text: field(form, 'text').value.trim().slice(0, 1500),
        imageUrl: safeImageUrl(field(form, 'image').value) ? field(form, 'image').value : null,
        shownAt: Date.now()
      });
      SoundManager.playNotification();
    });
    this.root.querySelector('#sceneHide').addEventListener('click', () => remove(sceneRef));
  },

  // ---------- Notas ----------
  async _mountNotes() {
    const area = this.root.querySelector('#masterNotes');
    const status = this.root.querySelector('#notesStatus');
    const code = RoomSystem.currentRoomCode;
    let timer = null;
    try {
      const snap = await getDoc(userDoc('notes', code));
      if (snap.exists()) area.value = snap.data().text || '';
    } catch (err) {
      console.warn('Livro: não foi possível ler as notas', err);
    }
    const save = async () => {
      try {
        await setDoc(userDoc('notes', code), { text: area.value.slice(0, 20000), updatedAt: serverTimestamp() });
        status.textContent = `Salvas às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Só você lê.`;
      } catch (err) {
        status.textContent = 'Não foi possível salvar. Copie o texto antes de sair.';
      }
    };
    area.addEventListener('input', () => {
      status.textContent = 'Salvando…';
      clearTimeout(timer);
      timer = setTimeout(save, 900);
    });
    area.addEventListener('blur', () => { if (timer) { clearTimeout(timer); timer = null; save(); } });
  },

  // ---------- Regras ----------
  _mountRules() {
    const list = this.root.querySelector('#rulesList');
    const search = this.root.querySelector('#rulesSearch');
    const render = () => {
      const found = searchConditions(search.value);
      list.innerHTML = found.length ? found.map(c => {
        const icon = c.icon ? `/img/ui/status/${c.icon}.png` : '';
        return `<details class="book-rule">
          <summary>${icon ? `<img src="${icon}" alt="">` : '<span class="book-rule-dot" aria-hidden="true"></span>'}
            <b>${escapeHtml(c.name)}</b><span class="text-muted">${escapeHtml(c.en)}</span></summary>
          <ul>${c.rules.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
        </details>`;
      }).join('') : '<p class="text-muted book-empty">Nenhuma condição com esse termo.</p>';
    };
    search.addEventListener('input', render);
    render();
    this.root.querySelector('#rulesCredit').innerHTML =
      `${escapeHtml(SRD_CHANGES)}<br>${escapeHtml(SRD_ATTRIBUTION)
        .replace('https://www.dndbeyond.com/srd', '<a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">https://www.dndbeyond.com/srd</a>')
        .replace('https://creativecommons.org/licenses/by/4.0/legalcode', '<a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">https://creativecommons.org/licenses/by/4.0/legalcode</a>')}`;
  },

  _toast(text) {
    const el = document.createElement('div');
    el.className = 'book-toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }
};

