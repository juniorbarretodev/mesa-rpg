import { ref, set, update, onValue, off } from "firebase/database";
import { rtdb } from './firebase.js';
import { AuthSystem } from './auth.js';
import { RoomSystem } from './room.js';
import { tokenInnerHtml, tokenHasArt, EmptyStates } from './assets.js';
import { tokenConditionsHtml } from './conditions-ui.js';
import { SoundManager } from './sounds.js';
import { Vitals } from './vitals.js';
import { escapeHtml } from './utils.js';

export const IMGBB_API_KEY = '00e4e8b63e8248b4e584774dad7cff00';
const IMGBB_URL = 'https://api.imgbb.com/1/upload';

export const TokenTypes = {
  PLAYER: 'player',
  ENEMY: 'enemy',
  NPC: 'npc',
  OBJECT: 'object'
};

// Arrastes que viram peça no tabuleiro. O navegador guarda o tipo em
// minúsculas (setData('npcCard') aparece como 'npccard' em types).
const PIECE_DRAGS = ['npccard', 'playercard', 'kitpiece'];
const isPieceDrag = (e) => [...(e.dataTransfer?.types || [])].some(t => PIECE_DRAGS.includes(String(t).toLowerCase()));

export const MapSystem = {
  currentMap: null,
  tokens: {},
  drawingData: null,
  listeners: [],
  drawingCanvas: null,
  drawingCtx: null,
  gridCanvas: null,
  gridCtx: null,
  isDrawing: false,
  gridVisible: false,

  async initialize(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="map-wrapper">
        <img id="mapImage" class="map-image" style="display: none;">
        <canvas id="mapGridCanvas" class="map-grid-canvas" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;"></canvas>
        <canvas id="mapDrawingCanvas" class="map-drawing-canvas" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;"></canvas>
        <div id="tokensLayer" class="tokens-layer"></div>
        <div class="map-drop-zone" id="mapDropZone">
          <img src="${EmptyStates.map}" alt="" class="pixel" width="96" height="96" style="opacity:0.9;margin-bottom:0.5rem;">
          <p>Arraste uma imagem de mapa aqui</p>
          <p class="text-muted" style="font-size: 0.85rem;">ou use "Carregar Mapa" / "Mapas prontos"</p>
        </div>
        <input type="file" id="mapFileInput" accept="image/*" style="display: none;">
      </div>
    `;

    const dropZone = container.querySelector('#mapDropZone');
    const fileInput = container.querySelector('#mapFileInput');
    const mapImage = container.querySelector('#mapImage');
    const drawingCanvas = container.querySelector('#mapDrawingCanvas');
    const gridCanvas = container.querySelector('#mapGridCanvas');

    this.drawingCanvas = drawingCanvas;
    this.gridCanvas = gridCanvas;

    const setupCanvas = () => {
      const wrapper = container.querySelector('.map-wrapper');
      drawingCanvas.width = wrapper.offsetWidth;
      drawingCanvas.height = wrapper.offsetHeight;
      this.drawingCtx = drawingCanvas.getContext('2d');
      this.loadDrawingData();
      
      gridCanvas.width = wrapper.offsetWidth;
      gridCanvas.height = wrapper.offsetHeight;
      this.gridCtx = gridCanvas.getContext('2d');
      this.renderGrid();
    };

    if (RoomSystem.isMaster) {
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
      });

      dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
      });

      dropZone.addEventListener('drop', async (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');

        // Check for card data transfer (NPC/player drag) first
        if (isPieceDrag(e)) {
          if (window.MasterSystem) {
            await window.MasterSystem.handleMapDrop(e);
          }
          return;
        }

        // Otherwise handle as map image
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
          this.uploadMapImage(file);
        }
      });

      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          this.uploadMapImage(file);
        }
      });

      // Also handle card drag on the map area even after map image is loaded
      const wrapper = container.querySelector('.map-wrapper');
      const tokensLayer = container.querySelector('#tokensLayer');

      wrapper.addEventListener('dragover', (e) => {
        if (isPieceDrag(e)) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      });

      wrapper.addEventListener('drop', async (e) => {
        if (isPieceDrag(e)) {
          e.preventDefault();
          if (window.MasterSystem) {
            await window.MasterSystem.handleMapDrop(e);
          }
        }
      });

      this.setupDrawing(drawingCanvas, container.querySelector('.map-wrapper'));

      window.addEventListener('resize', setupCanvas);
      setTimeout(setupCanvas, 100);
    } else {
      dropZone.style.display = 'none';
    }

    await this.loadMapData();
    this.subscribeToMap();
  },

  // Define a imagem do mapa (upload ou mapa pronto do kit de arte) e sincroniza com os jogadores.
  async setMapImageUrl(imageUrl) {
    if (!RoomSystem.currentRoomCode || !RoomSystem.isMaster || !imageUrl) return;

    await this.saveMapData({ imageUrl });

    const dropZone = document.getElementById('mapDropZone');
    const mapImage = document.getElementById('mapImage');
    if (dropZone) dropZone.style.display = 'none';
    if (mapImage) {
      mapImage.src = imageUrl;
      mapImage.style.display = 'block';
    }
  },

  async uploadMapImage(file) {
    const code = RoomSystem.currentRoomCode;
    if (!code || !RoomSystem.isMaster) return;

    try {
      const formData = new FormData();
      formData.append('key', import.meta.env?.VITE_IMGBB_API_KEY || IMGBB_API_KEY);
      formData.append('image', file);

      const response = await fetch(IMGBB_URL, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        await this.setMapImageUrl(data.data.url);
        return data.data.url;
      } else {
        throw new Error(data.error?.message || 'Erro no upload');
      }
    } catch (error) {
      console.error('Erro ao fazer upload do mapa:', error);
      alert('Erro ao fazer upload da imagem. Tente novamente.');
      return null;
    }
  },

  async saveMapData(data) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const updates = {};
    
    if (data.imageUrl) {
      updates['imageUrl'] = data.imageUrl;
    }
    
    if (this.drawingData && RoomSystem.isMaster) {
      updates['drawing'] = this.drawingData;
    }

    await update(ref(rtdb, `rooms/${code}/map`), updates);
  },

  async loadMapData() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const mapRef = ref(rtdb, `rooms/${code}/map`);
    
    return new Promise((resolve) => {
      onValue(mapRef, (snap) => {
        const data = snap.val();
        if (data) {
          this.currentMap = data;
          
          if (data.imageUrl) {
            const dropZone = document.getElementById('mapDropZone');
            const mapImage = document.getElementById('mapImage');
            if (dropZone && mapImage) {
              dropZone.style.display = 'none';
              mapImage.src = data.imageUrl;
              mapImage.style.display = 'block';
            }
          }
          
          if (data.drawing) {
            this.drawingData = data.drawing;
            this.loadDrawingData();
          }
          
          if (data.tokens) {
            this.tokens = data.tokens;
            this.renderTokens();
          }
        }
        resolve(data);
      }, { onlyOnce: true });
    });
  },

  subscribeToMap() {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    const mapRef = ref(rtdb, `rooms/${code}/map`);
    
    const listener = onValue(mapRef, (snap) => {
      const data = snap.val();
      if (!data) return;

      if (data.imageUrl !== this.currentMap?.imageUrl) {
        const dropZone = document.getElementById('mapDropZone');
        const mapImage = document.getElementById('mapImage');
        if (dropZone && mapImage) {
          dropZone.style.display = 'none';
          mapImage.src = data.imageUrl;
          mapImage.style.display = 'block';
        }
      }

      // Sem "tokens" = a última peça foi removida: limpa o tabuleiro também
      this.tokens = data.tokens || {};
      this.renderTokens();

      if (data.drawing && data.drawing !== this.drawingData) {
        this.drawingData = data.drawing;
        this.loadDrawingData();
      }
    });

    this.listeners.push({ ref: mapRef, listener });
  },

  setupDrawing(canvas, wrapper) {
    if (!RoomSystem.isMaster) return;

    const ctx = canvas.getContext('2d');
    let lastX = 0;
    let lastY = 0;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      // Converte da tela para os pixels internos do canvas (vale com o mapa escalado)
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width || 1),
        y: (clientY - rect.top) * (canvas.height / rect.height || 1)
      };
    };

    const startDrawing = (e) => {
      if (!RoomSystem.isMaster) return;
      this.isDrawing = true;
      const pos = getPos(e);
      lastX = pos.x;
      lastY = pos.y;
    };

    const draw = (e) => {
      if (!this.isDrawing || !RoomSystem.isMaster) return;
      e.preventDefault();
      
      const pos = getPos(e);
      ctx.beginPath();
      ctx.strokeStyle = '#c9a84c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      
      lastX = pos.x;
      lastY = pos.y;
    };

    const stopDrawing = () => {
      if (this.isDrawing && RoomSystem.isMaster) {
        this.isDrawing = false;
        this.saveDrawingData();
      }
    };

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);
    
    canvas.addEventListener('touchstart', startDrawing);
    canvas.addEventListener('touchmove', draw);
    canvas.addEventListener('touchend', stopDrawing);
  },

  async saveDrawingData() {
    if (!this.drawingCanvas || !RoomSystem.isMaster) return;
    
    this.drawingData = this.drawingCanvas.toDataURL('image/png');
    await this.saveMapData({ drawing: this.drawingData });
  },

  loadDrawingData() {
    if (!this.drawingCtx || !this.drawingData) return;
    
    const img = new Image();
    img.onload = () => {
      this.drawingCtx.clearRect(0, 0, this.drawingCanvas.width, this.drawingCanvas.height);
      this.drawingCtx.drawImage(img, 0, 0);
    };
    img.src = this.drawingData;
  },

  async clearDrawing() {
    if (!RoomSystem.isMaster) return;
    
    if (this.drawingCtx && this.drawingCanvas) {
      this.drawingCtx.clearRect(0, 0, this.drawingCanvas.width, this.drawingCanvas.height);
    }
    this.drawingData = null;
    await this.saveMapData({ drawing: null });
  },

  renderGrid() {
    if (!this.gridCtx || !this.gridCanvas) return;
    
    const ctx = this.gridCtx;
    const width = this.gridCanvas.width;
    const height = this.gridCanvas.height;
    const cellSize = Math.min(width, height) / 20;
    
    ctx.clearRect(0, 0, width, height);
    
    if (!this.gridVisible) return;
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x <= 20; x++) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, height);
      ctx.stroke();
    }
    
    for (let y = 0; y <= 20; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(width, y * cellSize);
      ctx.stroke();
    }
  },

  toggleGrid() {
    this.gridVisible = !this.gridVisible;
    this.renderGrid();
    return this.gridVisible;
  },

  // Ponto do mapa (em pixels lógicos 800×600) onde o evento aconteceu,
  // descontando a escala do mapa. Usado para a peça cair onde foi solta.
  pointFromEvent(e) {
    const layer = document.getElementById('tokensLayer');
    if (!layer || e.clientX == null) return {};
    const rect = layer.getBoundingClientRect();
    const scale = rect.width / layer.offsetWidth || 1;
    const half = 25; // a peça tem 50px; centraliza no cursor
    return {
      x: Math.round(Math.max(0, Math.min(layer.offsetWidth - 50, (e.clientX - rect.left) / scale - half))),
      y: Math.round(Math.max(0, Math.min(layer.offsetHeight - 50, (e.clientY - rect.top) / scale - half)))
    };
  },

  async addToken(tokenData) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return null;

    const tokenId = `token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const token = {
      id: tokenId,
      name: tokenData.name || 'Token',
      type: tokenData.type || TokenTypes.NPC,
      x: tokenData.x || 50,
      y: tokenData.y || 50,
      hp: tokenData.hp || 10,
      hpMax: tokenData.hpMax || 10,
      color: tokenData.color || this.getDefaultColor(tokenData.type),
      imageUrl: tokenData.imageUrl || null,
      visible: tokenData.visible !== false,
      ...tokenData
    };

    await set(ref(rtdb, `rooms/${code}/map/tokens/${tokenId}`), token);
    return token;
  },

  getDefaultColor(type) {
    const colors = {
      [TokenTypes.PLAYER]: '#c9a84c',
      [TokenTypes.ENEMY]: '#c0394f',
      [TokenTypes.NPC]: '#5ec8e5',
      [TokenTypes.OBJECT]: '#8a7f9a'
    };
    return colors[type] || colors[TokenTypes.NPC];
  },

  async updateToken(tokenId, updates) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    await update(ref(rtdb, `rooms/${code}/map/tokens/${tokenId}`), updates);
  },

  async moveToken(tokenId, x, y) {
    await this.updateToken(tokenId, { x, y });
  },

  async removeToken(tokenId) {
    const code = RoomSystem.currentRoomCode;
    if (!code) return;

    // Remove do estado local primeiro para evitar renderização stale
    delete this.tokens[tokenId];
    // Remove do RTDB
    await set(ref(rtdb, `rooms/${code}/map/tokens/${tokenId}`), null);
  },

  renderTokens() {
    const container = document.getElementById('tokensLayer');
    if (!container) return;

    container.innerHTML = '';

    Object.entries(this.tokens).forEach(([key, token]) => {
      // Skip null/undefined entries (can happen after RTDB deletion)
      if (!token || typeof token !== 'object') return;
      // Ensure token has an id — if the key IS the id, use it
      if (!token.id) token.id = key;
      // Ensure token has a name — skip unnamed tokens
      if (!token.name || typeof token.name !== 'string') return;
      // Peça escondida: jogadores não veem nem a posição; o mestre vê translúcida
      if (token.visible === false && !RoomSystem.isMaster) return;

      const canMove = RoomSystem.isMaster ||
        (token.type === TokenTypes.PLAYER && token.ownerId === AuthSystem.currentUser?.uid);
      
      const tokenEl = document.createElement('div');
      tokenEl.className = `map-token ${token.type}`;
      tokenEl.id = token.id;
      tokenEl.style.cssText = `
        left: ${token.x}px;
        top: ${token.y}px;
        border-color: ${token.color};
        background-color: ${token.imageUrl ? 'transparent' : token.color + '33'};
        ${token.visible === false ? 'opacity: 0.45;' : ''}
      `;

      tokenEl.innerHTML = tokenInnerHtml(token);
      if (tokenHasArt(token)) tokenEl.classList.add('has-art');

      if (token.hpMax > 0 && RoomSystem.isMaster) {
        const hpBar = document.createElement('div');
        hpBar.className = 'token-hp-bar';
        hpBar.style.cssText = `
          position: absolute;
          bottom: -8px;
          left: 0;
          width: 100%;
          height: 4px;
          background: #3a3760;
          border-radius: 2px;
        `;
        const hpFill = document.createElement('div');
        hpFill.style.cssText = `
          width: ${(token.hp / token.hpMax) * 100}%;
          height: 100%;
          background: ${token.hp / token.hpMax > 0.5 ? '#6abf78' : token.hp / token.hpMax > 0.25 ? '#d08a2c' : '#c0394f'};
          border-radius: 2px;
        `;
        hpBar.appendChild(hpFill);
        tokenEl.appendChild(hpBar);
      }

      // Condições em selos em volta da peça (todos veem, como na mesa física)
      const conds = tokenConditionsHtml(token);
      if (conds) tokenEl.insertAdjacentHTML('beforeend', conds);

      const nameLabel = document.createElement('div');
      nameLabel.className = 'token-name';
      nameLabel.textContent = token.name;
      tokenEl.appendChild(nameLabel);

      if (canMove) {
        this.makeTokenDraggable(tokenEl, token);
      }

      if (RoomSystem.isMaster) {
        // Um toque abre o menu da peça (ver makeTokenDraggable); "Editar" fica nele

        // X removal button
        const removeBtn = document.createElement('div');
        removeBtn.className = 'token-remove';
        removeBtn.style.cssText = `
          position:absolute;top:-6px;right:-6px;width:18px;height:18px;
          background:#c0394f;color:white;border-radius:50%;display:flex;align-items:center;
          justify-content:center;font-size:11px;cursor:pointer;z-index:20;
          border:1px solid rgba(255,255,255,0.3);line-height:1;
        `;
        removeBtn.textContent = '\u2715';
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (confirm(`Remover "${token.name}" do mapa?`)) {
            this.removeToken(token.id);
            SoundManager.playTokenRemove();
          }
        });
        tokenEl.appendChild(removeBtn);
      }

      container.appendChild(tokenEl);
    });
    // Avisa as outras regiões da mesa (ex.: "Em cena" do jogador)
    document.dispatchEvent(new CustomEvent("mesa:tokens", { detail: this.tokens }));
  },

  // Arrastar a peça com mouse, dedo ou caneta (Pointer Events).
  // Os eventos ficam presos à própria peça (setPointerCapture), então não
  // acumulam ouvintes no documento a cada redesenho.
  makeTokenDraggable(element, token) {
    let drag = null;
    element.style.touchAction = 'none'; // o dedo arrasta a peça, não a página

    element.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, .token-remove')) return;
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: token.x, y: token.y, moved: false };
      element.setPointerCapture(e.pointerId);
      element.style.cursor = 'grabbing';
      e.stopPropagation();
    });

    element.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      // O mapa pode estar reduzido ou ampliado com transform: scale();
      // converte o deslocamento da tela para o tamanho lógico do mapa.
      const parent = element.parentElement;
      const scale = parent.getBoundingClientRect().width / parent.offsetWidth || 1;
      const dx = (e.clientX - drag.startX) / scale;
      const dy = (e.clientY - drag.startY) / scale;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return; // toque parado = clique
      drag.moved = true;
      element.style.left = `${Math.max(0, Math.min(parent.offsetWidth - 50, drag.x + dx))}px`;
      element.style.top = `${Math.max(0, Math.min(parent.offsetHeight - 50, drag.y + dy))}px`;
    });

    const finish = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      element.style.cursor = 'grab';
      // Toque parado numa peça: o mestre abre o menu dela (dano, cura, escudo...)
      if (!moved) {
        if (RoomSystem.isMaster) (window.MasterSystem?.actOn ? window.MasterSystem.actOn(token) : this.showTokenEditor(token));
        return;
      }
      const newX = parseInt(element.style.left);
      const newY = parseInt(element.style.top);
      if (newX !== token.x || newY !== token.y) {
        this.moveToken(token.id, newX, newY);
        token.x = newX;
        token.y = newY;
      }
    };
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
  },

  showTokenEditor(token) {
    // Peça de jogador: vida e nome vêm da ficha, e o tipo não muda
    const isPlayer = token.type === 'player';
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-content">
        <h3>Editar peça: ${escapeHtml(token.name)}</h3>
        <div class="form-group">
          <label for="tokenName">Nome</label>
          <input type="text" id="tokenName" value="${escapeHtml(token.name)}" ${isPlayer ? 'disabled title="O nome vem da ficha do jogador"' : ''}>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="tokenHp">HP</label>
            <input type="number" id="tokenHp" value="${token.hp}" min="0">
          </div>
          <div class="form-group">
            <label for="tokenHpMax">HP Max</label>
            <input type="number" id="tokenHpMax" value="${token.hpMax}" min="1">
          </div>
        </div>
        ${isPlayer ? '<p class="text-muted" style="font-size:0.85rem;">Peça de jogador: a vida salva aqui vai direto para a ficha.</p>' : `<div class="form-group">
          <label for="tokenType">Tipo</label>
          <select id="tokenType">
            <option value="enemy" ${token.type === 'enemy' ? 'selected' : ''}>Inimigo</option>
            <option value="npc" ${token.type === 'npc' ? 'selected' : ''}>NPC</option>
            <option value="object" ${token.type === 'object' ? 'selected' : ''}>Objeto</option>
          </select>
        </div>`}
        <div class="form-group">
          <label>
            <input type="checkbox" id="tokenVisible" ${token.visible ? 'checked' : ''}>
            Visível para jogadores
          </label>
        </div>
        <div class="modal-actions">
          <button class="btn btn-danger" id="deleteToken">Excluir</button>
          <button class="btn btn-secondary" id="cancelToken">Cancelar</button>
          <button class="btn btn-primary" id="saveToken">Salvar</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('#saveToken').addEventListener('click', async () => {
      const hpMax = Math.max(1, parseInt(document.getElementById('tokenHpMax').value) || 1);
      const vitals = {
        hp: Math.max(0, Math.min(hpMax, parseInt(document.getElementById('tokenHp').value) || 0)),
        hpMax
      };
      if (!isPlayer) vitals.name = document.getElementById('tokenName').value.trim() || token.name;

      // Vida e nome vão para a fonte (ficha ou card do NPC); a peça é espelhada
      const hasSource = await Vitals.writeForToken(token, vitals);
      const tokenUpdates = { ...vitals, visible: document.getElementById('tokenVisible').checked };
      if (!isPlayer) tokenUpdates.type = document.getElementById('tokenType').value;
      if (hasSource) { delete tokenUpdates.hp; delete tokenUpdates.hpMax; }
      await this.updateToken(token.id, tokenUpdates);
      document.body.removeChild(modal);
    });

    modal.querySelector('#cancelToken').addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    modal.querySelector('#deleteToken').addEventListener('click', async () => {
      await this.removeToken(token.id);
      SoundManager.playTokenRemove();
      document.body.removeChild(modal);
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        document.body.removeChild(modal);
      }
    });
  },

  unsubscribe() {
    this.listeners.forEach(({ ref: mapRef, listener }) => {
      off(mapRef, 'value', listener);
    });
    this.listeners = [];
  }
};

export default MapSystem;
