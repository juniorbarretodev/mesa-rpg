// Catálogo central dos assets de arte (public/img).
// Arquivos em public/ são servidos pelo Vite a partir da raiz do site,
// então '/img/...' funciona tanto em desenvolvimento quanto no build.

import { escapeHtml, safeImageUrl } from './utils.js';
import { isBodyArt, cardSrc, animSrc } from './pieces.js';

const IMG = '/img';

export const Portraits = {
  heroes: [
    { id: 'aventureiro', label: 'Aventureiro', src: `${IMG}/tokens/heroes/aventureiro.png` },
    { id: 'guerreiro',   label: 'Guerreiro',   src: `${IMG}/tokens/heroes/guerreiro.png` },
    { id: 'mago',        label: 'Mago',        src: `${IMG}/tokens/heroes/mago.png` },
    { id: 'ladino',      label: 'Ladino',      src: `${IMG}/tokens/heroes/ladino.png` },
    { id: 'clerigo',     label: 'Clérigo',     src: `${IMG}/tokens/heroes/clerigo.png` },
    { id: 'patrulheiro', label: 'Patrulheiro', src: `${IMG}/tokens/heroes/patrulheiro.png` }
  ],
  enemies: [
    { id: 'orc',       label: 'Orc',       src: `${IMG}/tokens/enemies/orc.png` },
    { id: 'goblin',    label: 'Goblin',    src: `${IMG}/tokens/enemies/goblin.png` },
    { id: 'esqueleto', label: 'Esqueleto', src: `${IMG}/tokens/enemies/esqueleto.png` },
    { id: 'lobo',      label: 'Lobo',      src: `${IMG}/tokens/enemies/lobo.png` }
  ],
  npcs: [
    { id: 'mago-anciao', label: 'Mago Ancião', src: `${IMG}/tokens/npcs/mago-anciao.png` },
    { id: 'aldeao',      label: 'Aldeão',      src: `${IMG}/tokens/npcs/aldeao.png` },
    { id: 'guarda',      label: 'Guarda',      src: `${IMG}/tokens/npcs/guarda.png` }
  ],
  objects: [
    { id: 'bau-fechado', label: 'Baú',        src: `${IMG}/tokens/objects/bau-fechado.png` },
    { id: 'bau-aberto',  label: 'Baú aberto', src: `${IMG}/tokens/objects/bau-aberto.png` },
    { id: 'barril',      label: 'Barril',     src: `${IMG}/tokens/objects/barril.png` },
    { id: 'caixote',     label: 'Caixote',    src: `${IMG}/tokens/objects/caixote.png` },
    { id: 'fogueira',    label: 'Fogueira',   src: `${IMG}/tokens/objects/fogueira.png` },
    { id: 'porta',       label: 'Porta',      src: `${IMG}/tokens/objects/porta.png` },
    { id: 'pilar',       label: 'Pilar',      src: `${IMG}/tokens/objects/pilar.png` },
    { id: 'estante',     label: 'Estante',    src: `${IMG}/tokens/objects/estante.png` },
    { id: 'mesa',        label: 'Mesa',       src: `${IMG}/tokens/objects/mesa.png` }
  ]
};

// Retratos sugeridos primeiro em cada tipo de NPC criado pelo mestre.
export const PortraitGroupsByAlignment = {
  hostile:  ['enemies', 'npcs', 'objects'],
  neutral:  ['npcs', 'objects', 'enemies'],
  friendly: ['npcs', 'heroes', 'objects']
};

const TokenFrames = {
  player: `${IMG}/tokens/frames/player.png`,
  enemy:  `${IMG}/tokens/frames/enemy.png`,
  npc:    `${IMG}/tokens/frames/npc.png`,
  friendly: `${IMG}/tokens/frames/npc.png`,
  object: `${IMG}/tokens/frames/object.png`
};

export const DiceIcons = {
  '1d4':   `${IMG}/ui/dice/d4.png`,
  '1d6':   `${IMG}/ui/dice/d6.png`,
  '1d8':   `${IMG}/ui/dice/d8.png`,
  '1d10':  `${IMG}/ui/dice/d10.png`,
  '1d12':  `${IMG}/ui/dice/d12.png`,
  '1d20':  `${IMG}/ui/dice/d20.png`,
  '1d100': `${IMG}/ui/dice/d100.png`,
  '2d6':   `${IMG}/ui/dice/2d6.png`
};

// Mapas prontos. `music` é a faixa de js/music-tracks.js que toca com o mapa;
// `group` agrupa os mapas no livro do mestre (MAP_GROUPS).
// Mapas novos: tools/maps/importar_mapas.py adiciona a linha aqui.
export const MAP_GROUPS = [
  { id: 'cidade',   label: 'Cidade e vila' },
  { id: 'corte',    label: 'Corte e palácio' },
  { id: 'natureza', label: 'Estrada e natureza' },
  { id: 'mar',      label: 'Mar e rio' },
  { id: 'masmorra', label: 'Masmorras e covis' },
  { id: 'terror',   label: 'Terror e mortos-vivos' }
];

export const PresetMaps = [
  { id: 'taverna',  label: 'Taverna',        src: `${IMG}/maps/taverna.png`,  music: 'taverna', group: 'cidade' },
  { id: 'masmorra', label: 'Masmorra',       src: `${IMG}/maps/masmorra.png`, music: 'masmorra', group: 'masmorra' },
  { id: 'floresta', label: 'Estrada na floresta', src: `${IMG}/maps/floresta.png`, music: 'floresta', group: 'natureza' },
  { id: 'caverna',  label: 'Caverna',        src: `${IMG}/maps/caverna.png`,  music: 'caverna', group: 'masmorra' },
  { id: 'praca',    label: 'Praça da vila',  src: `${IMG}/maps/praca.png`,    music: 'praca', group: 'cidade' },
  { id: 'acampamento', label: 'Acampamento', src: `${IMG}/maps/acampamento.png`, music: 'acampamento', group: 'natureza' },
  { id: 'castelo', label: 'Salão do trono', src: `${IMG}/maps/castelo.png`, music: 'castelo', group: 'corte' },
  { id: 'cemiterio', label: 'Cemitério ao luar', src: `${IMG}/maps/cemiterio.png`, music: 'cemiterio', group: 'terror' },
  { id: 'pantano', label: 'Pântano', src: `${IMG}/maps/pantano.png`, music: 'pantano', group: 'natureza' },
  { id: 'porto', label: 'Porto e cais', src: `${IMG}/maps/porto.png`, music: 'porto', group: 'mar' },
  { id: 'templo', label: 'Templo', src: `${IMG}/maps/templo.png`, music: 'templo', group: 'cidade' },
  { id: 'acampamento-novo', label: 'Acampamento na colina', src: `${IMG}/maps/acampamento-novo.png`, music: 'acampamento', group: 'natureza' },
  { id: 'biblioteca', label: 'Biblioteca do mago', src: `${IMG}/maps/biblioteca.png`, music: 'templo', group: 'cidade' },
  { id: 'bosque-fadas', label: 'Bosque das fadas', src: `${IMG}/maps/bosque-fadas.png`, music: 'fadas', group: 'natureza' },
  { id: 'cadeia', label: 'Cadeia da cidade', src: `${IMG}/maps/cadeia.png`, music: 'masmorra', group: 'cidade' },
  { id: 'caravana', label: 'Caravana na estrada', src: `${IMG}/maps/caravana.png`, music: 'floresta', group: 'natureza' },
  { id: 'covil-dragao', label: 'Covil do dragão', src: `${IMG}/maps/covil-dragao.png`, music: 'dragao', group: 'masmorra', boss: true },
  { id: 'cripta-lich', label: 'Cripta do lich', src: `${IMG}/maps/cripta-lich.png`, music: 'lich', group: 'terror', boss: true },
  { id: 'mansao-vampiro', label: 'Mansão do vampiro', src: `${IMG}/maps/mansao-vampiro.png`, music: 'vampiro', group: 'terror' },
  { id: 'mercado', label: 'Mercado da cidade', src: `${IMG}/maps/mercado.png`, music: 'praca', group: 'cidade' },
  { id: 'mina-anoes', label: 'Mina dos anões', src: `${IMG}/maps/mina-anoes.png`, music: 'anoes', group: 'masmorra' },
  { id: 'navio-interior', label: 'Porão do navio', src: `${IMG}/maps/navio-interior.png`, music: 'porto', group: 'mar' },
  { id: 'navio-pirata', label: 'Navio pirata', src: `${IMG}/maps/navio-pirata.png`, music: 'porto', group: 'mar' },
  { id: 'oficina-gnomos', label: 'Oficina dos gnomos', src: `${IMG}/maps/oficina-gnomos.png`, music: 'anoes', group: 'cidade' },
  { id: 'quarto-estalagem', label: 'Quartos da estalagem', src: `${IMG}/maps/quarto-estalagem.png`, music: 'taverna', group: 'cidade' },
  { id: 'rio-amazonico', label: 'Rio amazônico', src: `${IMG}/maps/rio-amazonico.png`, music: 'rio', group: 'mar' },
  { id: 'sala-guerra', label: 'Sala de guerra', src: `${IMG}/maps/sala-guerra.png`, music: 'castelo', group: 'corte' },
  { id: 'salao-baile', label: 'Salão de baile', src: `${IMG}/maps/salao-baile.png`, music: 'corte', group: 'corte' },
  { id: 'teatro', label: 'Teatro', src: `${IMG}/maps/teatro.png`, music: 'corte', group: 'corte' },
  { id: 'vilarejo', label: 'Vilarejo do interior', src: `${IMG}/maps/vilarejo.png`, music: 'estrada', group: 'cidade' }
  // [mapas-novos]
];

// Música do mapa pela URL da imagem (mapa enviado pelo mestre não tem música própria)
export function musicForMap(url) {
  if (!url) return null;
  let path = String(url);
  try { path = new URL(path, 'http://x').pathname; } catch { /* usa como veio */ }
  return PresetMaps.find(m => path === m.src || path.endsWith(m.src))?.music || null;
}

// Música de batalha do mapa: "Fúria Ancestral" nos covis de chefe
export function battleTrackForMap(url) {
  if (!url) return 'batalha';
  let path = String(url);
  try { path = new URL(path, 'http://x').pathname; } catch { /* usa como veio */ }
  return PresetMaps.find(m => path === m.src || path.endsWith(m.src))?.boss ? 'chefe' : 'batalha';
}

export const EmptyStates = {
  players: `${IMG}/states/sem-jogadores.png`,
  map:     `${IMG}/states/sem-mapa.png`,
  rolls:   `${IMG}/states/sem-rolagens.png`
};

// Herói padrão de um jogador sem avatar, escolhido pela classe da ficha
// (Aventureiro quando a classe não é conhecida).
const HERO_IDS = ['aventureiro', 'guerreiro', 'maga', 'ladino', 'clerigo', 'patrulheiro'];
function heroIdForClass(className) {
  const key = String(className || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const aliases = { arqueiro: 'patrulheiro', ranger: 'patrulheiro', mago: 'maga', feiticeiro: 'maga', bruxo: 'maga' };
  const id = aliases[key] || key;
  return HERO_IDS.includes(id) ? id : 'aventureiro';
}

// Rosto (listas, cards, ficha)
export function heroPortraitForClass(className) {
  return `${IMG}/pecas/cartao/${heroIdForClass(className)}.png`;
}

// Corpo inteiro (peça do tabuleiro)
export function heroBodyForClass(className) {
  return `${IMG}/pecas/corpo/${heroIdForClass(className)}.png`;
}

// Conteúdo interno de uma peça do tabuleiro.
//   corpo inteiro: base colorida no chão da casa + o personagem em pé sobre ela
//   outra imagem (foto do jogador, peças antigas, objetos): retrato redondo com moldura
//   sem imagem: a inicial do nome
export function tokenInnerHtml(token) {
  const custom = safeImageUrl(token.avatarUrl) || safeImageUrl(token.imageUrl);
  const portrait = custom || (token.type === 'player' ? heroBodyForClass(token.className) : '');

  if (!portrait) {
    return `<span>${escapeHtml(token.name?.charAt(0)?.toUpperCase() || '?')}</span>`;
  }

  if (isBodyArt(portrait)) {
    const body = `<img class="token-body" src="${portrait}" alt="" draggable="false">`;
    // Peça animada (dragões): o navegador usa o WebP animado, mas fica com o
    // desenho parado se a pessoa pediu menos movimento no sistema
    const anim = animSrc(portrait);
    return '<span class="token-base" aria-hidden="true"></span>'
         + (anim
           ? `<picture><source srcset="${anim}" type="image/webp" media="(prefers-reduced-motion: no-preference)">${body}</picture>`
           : body);
  }

  const frame = TokenFrames[token.type] || TokenFrames.npc;
  return `<img class="token-portrait" src="${portrait}" alt="" draggable="false">`
       + `<img class="token-frame pixel" src="${frame}" alt="" draggable="false">`;
}

export function tokenHasArt(token) {
  return Boolean(safeImageUrl(token.avatarUrl) || safeImageUrl(token.imageUrl) || token.type === 'player');
}

export function tokenHasBody(token) {
  const custom = safeImageUrl(token.avatarUrl) || safeImageUrl(token.imageUrl);
  return custom ? isBodyArt(custom) : token.type === 'player';
}

// Imagem para listas e cards (o rosto, quando a peça é de corpo inteiro)
export { cardSrc };

// Avatar das listas de jogadores: foto do perfil, coroa para o mestre
// ou retrato da classe (Aventureiro quando a classe não é conhecida).
export function playerAvatarHtml(player, className) {
  const style = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
  const custom = safeImageUrl(player?.avatarUrl);
  if (custom) return `<img src="${custom}" style="${style}" alt="">`;
  if (player?.role === 'master') {
    return `<img src="${IMG}/ui/markers/mestre.png" class="pixel" style="width:70%;height:70%;object-fit:contain;" alt="">`;
  }
  return `<img src="${heroPortraitForClass(className)}" class="pixel" style="${style}" alt="">`;
}

// ---------- Barras e status (peças de interface do kit) ----------

// Barra de HP em pixel art; pct de 0 a 100. "small" para cards compactos.
export function hpBarHtml(pct, { small = false, mana = false } = {}) {
  const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const warn = !mana && p <= 25 ? ' warn' : '';
  return `<div class="pixel-bar${small ? ' pixel-bar-sm' : ''}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100">`
       + `<div class="pixel-bar-fill${mana ? ' mana' : ''}${warn}" style="--pct:${p}"></div></div>`;
}

const STATUS_ICONS = {
  envenenado: 'veneno', veneno: 'veneno',
  queimando: 'queimando', queimado: 'queimando',
  congelado: 'congelado', paralizado: 'congelado', paralisado: 'congelado',
  atordoado: 'atordoado', assustado: 'atordoado',
  abencoado: 'abencoado',
  sangrando: 'sangramento',
  protegido: 'escudo', escudo: 'escudo',
  invisivel: 'invisivel', cego: 'invisivel'
};

export function statusIconSrc(name) {
  const key = String(name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const file = STATUS_ICONS[key];
  return file ? `${IMG}/ui/status/${file}.png` : '';
}

// Badges de status com o ícone do kit (quando houver) + nome escapado.
export function statusBadgesHtml(list) {
  return (list || [])
    .filter(s => s && s !== '—')
    .map(s => {
      const icon = statusIconSrc(s);
      return `<span class="status-badge">${icon ? `<img src="${icon}" alt="">` : ''}${escapeHtml(s)}</span>`;
    })
    .join('');
}
