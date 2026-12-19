// Catálogo das peças de corpo inteiro (public/img/pecas, geradas por
// tools/tokens/importar_pecas.py a partir de docs/arte/folhas).
//
// Cada peça tem duas imagens com o mesmo nome:
//   corpo/<id>.png   o personagem inteiro, em pé no tabuleiro
//   cartao/<id>.png  o rosto, para listas, cards e fichas
//
// size: casas que a peça ocupa de lado no tabuleiro (1 casa = 1,5 m).
//   1 = pequeno ou médio, 2 = grande, 3 = enorme, 4 = imenso (SRD 5.2.1).
// align: tipo sugerido quando o mestre põe a peça em cena.
// Funções puras: tests/pieces.test.js.

const ROOT = '/img/pecas';
const OLD = '/img/tokens';

export const PIECE_GROUPS = [
  { id: 'herois',   label: 'Heróis e aventureiros' },
  { id: 'racas',    label: 'Raças de herói' },
  { id: 'povos',    label: 'Povos da fantasia' },
  { id: 'realeza',  label: 'Realeza e nobreza' },
  { id: 'fe',       label: 'Fé e magia' },
  { id: 'cidade',   label: 'Cidade e campo' },
  { id: 'foradalei', label: 'Fora da lei' },
  { id: 'animais',  label: 'Animais' },
  { id: 'mortos',   label: 'Mortos-vivos' },
  { id: 'monstros', label: 'Monstros' },
  { id: 'folclore', label: 'Folclore brasileiro' },
  { id: 'dragoes',  label: 'Dragões' },
  { id: 'objetos',  label: 'Objetos' }
];

// [id, nome, grupo, tamanho, tipo sugerido]
const F = 'friendly', N = 'neutral', H = 'hostile';
const LIST = [
  ['guerreiro', 'Guerreiro', 'herois', 1, F],
  ['maga', 'Maga', 'herois', 1, F],
  ['clerigo', 'Clérigo', 'herois', 1, F],
  ['ladino', 'Ladino', 'herois', 1, F],
  ['patrulheiro', 'Patrulheiro', 'herois', 1, F],
  ['aventureiro', 'Aventureiro', 'herois', 1, F],
  ['cacador-vampiros', 'Caçador de vampiros', 'herois', 1, F],

  ['draconato', 'Draconato', 'racas', 1, N],
  ['povo-lobo', 'Povo-lobo', 'racas', 1, N],
  ['tiefling', 'Tiefling', 'racas', 1, N],
  ['aasimar', 'Aasimar', 'racas', 1, N],
  ['golias', 'Golias', 'racas', 1, N],
  ['halfling', 'Halfling', 'racas', 1, N],

  ['alto-elfo', 'Alto elfo', 'povos', 1, N],
  ['alta-elfa', 'Alta elfa', 'povos', 1, N],
  ['elfo-negro', 'Elfo negro', 'povos', 1, N],
  ['elfa-negra', 'Elfa negra', 'povos', 1, N],
  ['anao', 'Anão', 'povos', 1, N],
  ['gnomo', 'Gnomo', 'povos', 1, N],
  ['fada', 'Fada', 'povos', 1, N],
  ['sereia', 'Sereia', 'povos', 1, N],
  ['elfa-sedutora', 'Elfa sedutora', 'povos', 1, N],

  ['rei', 'Rei', 'realeza', 1, N],
  ['rainha', 'Rainha', 'realeza', 1, N],
  ['princesa', 'Princesa', 'realeza', 1, N],
  ['aristocrata', 'Aristocrata', 'realeza', 1, N],
  ['atriz', 'Atriz', 'realeza', 1, N],
  ['espadachim', 'Espadachim de elite', 'realeza', 1, N],

  ['santo', 'Santo', 'fe', 1, F],
  ['paladina', 'Paladina', 'fe', 1, F],
  ['monge', 'Monge', 'fe', 1, N],
  ['elfa-arquimaga', 'Elfa arquimaga', 'fe', 1, N],
  ['alquimista', 'Médica alquimista', 'fe', 1, N],
  ['bruxa', 'Bruxa', 'fe', 1, H],

  ['fazendeiro', 'Fazendeiro', 'cidade', 1, N],
  ['pescador', 'Pescador', 'cidade', 1, N],
  ['ferreira', 'Ferreira', 'cidade', 1, N],
  ['bardo', 'Bardo', 'cidade', 1, N],
  ['taverneiro', 'Taverneiro', 'cidade', 1, N],
  ['garconete', 'Garçonete', 'cidade', 1, N],
  ['curandeira', 'Curandeira', 'cidade', 1, N],
  ['mercador', 'Mercador ganancioso', 'cidade', 1, N],
  ['vagabundo', 'Vagabundo', 'cidade', 1, N],
  ['cortesa', 'Cortesã', 'cidade', 1, N],
  ['cafajeste', 'Cafajeste', 'cidade', 1, N],

  ['bandido', 'Bandido', 'foradalei', 1, H],
  ['chefe-bandidos', 'Chefe dos bandidos', 'foradalei', 1, H],
  ['pirata', 'Pirata', 'foradalei', 1, H],
  ['capitao-pirata', 'Capitão pirata', 'foradalei', 1, H],

  ['cachorro-caramelo', 'Cachorro caramelo', 'animais', 1, F],
  ['cavalo', 'Cavalo', 'animais', 2, N],

  ['lich', 'Lich', 'mortos', 1, H],
  ['zumbi', 'Zumbi', 'mortos', 1, H],
  ['espectro', 'Espectro', 'mortos', 1, H],
  ['vampiro', 'Vampiro', 'mortos', 1, H],
  ['vampira', 'Vampira', 'mortos', 1, H],

  ['lobisomem', 'Lobisomem', 'monstros', 1, H],
  ['lamia', 'Lâmia', 'monstros', 2, H],
  ['ente', 'Ente', 'monstros', 3, N],
  ['ogro', 'Ogro', 'monstros', 2, H],
  ['kobold', 'Kobold', 'monstros', 1, H],
  ['gosma', 'Gosma', 'monstros', 2, H],
  ['mimico', 'Mímico', 'monstros', 1, H],
  ['sucubo', 'Súcubo', 'monstros', 1, H],

  ['curupira', 'Curupira', 'folclore', 1, N],
  ['saci', 'Saci', 'folclore', 1, N],
  ['caipora', 'Caipora', 'folclore', 1, N],
  ['iara', 'Iara', 'folclore', 1, H],
  ['comadre-fulozinha', 'Comadre Fulozinha', 'folclore', 1, N],
  ['naia', 'Naiá', 'folclore', 1, F],
  ['boto', 'Boto', 'folclore', 1, N],
  ['mapinguari', 'Mapinguari', 'folclore', 2, H],
  ['mula-sem-cabeca', 'Mula sem cabeça', 'folclore', 2, H],
  ['boitata', 'Boitatá', 'folclore', 3, H],
  ['cuca', 'Cuca', 'folclore', 1, H],
  ['corpo-seco', 'Corpo-seco', 'folclore', 1, H],
  ['matinta-pereira', 'Matinta Pereira', 'folclore', 1, H],

  ['dragao-jovem', 'Dragão vermelho jovem', 'dragoes', 2, H],
  ['dragao-vermelho', 'Dragão vermelho ancião', 'dragoes', 4, H],
  ['dragao-dourado', 'Dragão dourado ancião', 'dragoes', 4, N],
  ['dragao-negro', 'Dragão negro ancião', 'dragoes', 4, H],
  ['dragao-azul', 'Dragão azul ancião', 'dragoes', 4, H],
  ['dragao-prateado', 'Dragão prateado ancião', 'dragoes', 4, N],
  ['dracolich', 'Dracolich', 'dragoes', 4, H]
];

// Peças antigas do kit (retrato redondo, sem corpo inteiro): continuam valendo
const OLD_LIST = [
  ['aldeao', 'Aldeão', 'cidade', 'npcs', N],
  ['guarda', 'Guarda', 'cidade', 'npcs', N],
  ['mago-anciao', 'Mago ancião', 'cidade', 'npcs', N],
  ['lobo', 'Lobo', 'animais', 'enemies', H],
  ['esqueleto', 'Esqueleto', 'mortos', 'enemies', H],
  ['goblin', 'Goblin', 'monstros', 'enemies', H],
  ['orc', 'Orc', 'monstros', 'enemies', H]
];
const OBJECTS = [
  ['bau-fechado', 'Baú'], ['bau-aberto', 'Baú aberto'], ['barril', 'Barril'], ['caixote', 'Caixote'],
  ['fogueira', 'Fogueira'], ['porta', 'Porta'], ['pilar', 'Pilar'], ['estante', 'Estante'], ['mesa', 'Mesa']
];

export const PIECES = [
  ...LIST.map(([id, label, group, size, align]) => ({
    id, label, group, size, align, body: true,
    src: `${ROOT}/corpo/${id}.png`, card: `${ROOT}/cartao/${id}.png`
  })),
  ...OLD_LIST.map(([id, label, group, folder, align]) => ({
    id, label, group, size: 1, align, body: false,
    src: `${OLD}/${folder}/${id}.png`, card: `${OLD}/${folder}/${id}.png`
  })),
  ...OBJECTS.map(([id, label]) => ({
    id, label, group: 'objetos', size: 1, align: null, body: false, object: true,
    src: `${OLD}/objects/${id}.png`, card: `${OLD}/objects/${id}.png`
  }))
];

const BY_ID = new Map(PIECES.map(p => [p.id, p]));
const BY_SRC = new Map(PIECES.map(p => [p.src, p]));

export const pieceById = (id) => BY_ID.get(id) || null;

export function piecesInGroup(groupId) {
  return PIECES.filter(p => p.group === groupId);
}

// Caminho da imagem sem domínio nem "?v=" (vale para URL completa ou relativa)
function pathOf(url) {
  const s = String(url || '');
  try { return new URL(s, 'http://x').pathname; } catch { return s; }
}

export function pieceBySrc(url) {
  if (!url) return null;
  return BY_SRC.get(pathOf(url)) || null;
}

// É um desenho de corpo inteiro (fica em pé no tabuleiro)?
export function isBodyArt(url) {
  return /\/img\/pecas\/corpo\/[a-z0-9-]+\.png$/.test(pathOf(url));
}

// Imagem para listas e cards: o rosto quando for peça de corpo inteiro
export function cardSrc(url) {
  if (!url) return '';
  const path = pathOf(url);
  const m = path.match(/^\/img\/pecas\/corpo\/([a-z0-9-]+)\.png$/);
  return m ? `${ROOT}/cartao/${m[1]}.png` : url;
}

// Peças que se mexem no tabuleiro: WebP animado em anim/<id>.webp, gerado por
// tools/tokens/animar_dragoes.py a partir de docs/arte/animacoes/dragoes.mp4.
// O cartão continua parado.
const ANIMATED = new Set(['dragao-vermelho', 'dragao-dourado', 'dragao-negro', 'dragao-azul', 'dragao-prateado', 'dracolich']);

export function animSrc(url) {
  const m = pathOf(url).match(/^\/img\/pecas\/corpo\/([a-z0-9-]+)\.png$/);
  return m && ANIMATED.has(m[1]) ? `${ROOT}/anim/${m[1]}.webp` : '';
}

// Tamanho sugerido (casas de lado) pela imagem da peça
export function sizeForSrc(url) {
  return pieceBySrc(url)?.size || 1;
}

// Busca sem acento: "dragao" acha "Dragão"
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function searchPieces(query) {
  const q = fold(query).trim();
  if (!q) return PIECES;
  return PIECES.filter(p => fold(p.label).includes(q) || p.id.includes(q));
}
