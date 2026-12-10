// Fichas prontas das peças (js/pieces.js): vida, CA, iniciativa, bônus de
// resistência, defesas e ações, no formato do card de NPC e do bestiário.
//
// Fonte de cada ficha (campo `source`):
//   'srd'      números de uma criatura do D&D 5e (SRD, licença CC-BY-4.0),
//              com o nome da criatura em `base`;
//   'adaptado' montada a partir de uma criatura do SRD, mudando o que o
//              personagem pede (ex.: povo-lobo a partir do batedor);
//   'folclore' criação nossa para o folclore brasileiro, no nível de poder
//              de criaturas parecidas do SRD.
// Os números do SRD foram escritos de memória: confira com o livro antes de
// uma luta importante. Funções puras: tests/npc-sheets.test.js.

import { normalizeNpcActions } from './npc-actions.js';
import { normalizeDefenses } from './rules5e.js';

const atk = (name, dice, damageType, toHit) => ({ name, dice, damageType, resolve: 'attack', toHit });
const save = (name, dice, damageType, saveKey, dc, onSave = 'half') => ({ name, dice, damageType, resolve: 'save', save: saveKey, dc, onSave });
const auto = (name, dice, damageType) => ({ name, dice, damageType, resolve: 'auto' });

// id -> ficha
const S = {
  // ---------- Heróis e aventureiros (aliados) ----------
  guerreiro: { source: 'srd', base: 'Cavaleiro', ac: 18, hpMax: 52, initMod: 0, saveMod: 2,
    actions: [atk('Espada grande', '2d6+3', 'cortante', 5)], notes: 'Lidera a linha de frente.' },
  maga: { source: 'srd', base: 'Mago', ac: 12, hpMax: 40, initMod: 2, saveMod: 3,
    actions: [atk('Raio de fogo', '2d10', 'fogo', 6), save('Bola de fogo', '8d6', 'fogo', 'des', 14)],
    notes: 'Armadura arcana sobe a CA para 15.' },
  clerigo: { source: 'srd', base: 'Sacerdote', ac: 13, hpMax: 27, initMod: 0, saveMod: 3,
    actions: [atk('Maça', '1d6+2', 'concussao', 2), save('Chama sagrada', '2d8', 'radiante', 'des', 13, 'none')],
    notes: 'Cura: Curar ferimentos 1d8+3.' },
  ladino: { source: 'srd', base: 'Espião', ac: 12, hpMax: 27, initMod: 2, saveMod: 2,
    actions: [atk('Espada curta', '1d6+2', 'perfurante', 4), atk('Ataque furtivo', '2d6+2', 'perfurante', 4)] },
  patrulheiro: { source: 'srd', base: 'Batedor', ac: 13, hpMax: 16, initMod: 2, saveMod: 2,
    actions: [atk('Arco longo', '1d8+2', 'perfurante', 4), atk('Espada curta', '1d6+2', 'perfurante', 4)] },
  aventureiro: { source: 'srd', base: 'Guarda', ac: 16, hpMax: 11, initMod: 1, saveMod: 1,
    actions: [atk('Lança', '1d6+1', 'perfurante', 3)] },
  'cacador-vampiros': { source: 'adaptado', base: 'Veterano', ac: 17, hpMax: 58, initMod: 1, saveMod: 3,
    resist: ['necrotico'],
    actions: [atk('Espada longa', '1d8+3', 'cortante', 5), atk('Besta pesada', '1d10+1', 'perfurante', 3), auto('Água benta', '2d6', 'radiante')],
    notes: 'Água benta só fere mortos-vivos e demônios.' },

  // ---------- Raças de herói ----------
  draconato: { source: 'adaptado', base: 'Guarda', ac: 16, hpMax: 18, initMod: 0, saveMod: 2, resist: ['fogo'],
    actions: [atk('Espada longa', '1d8+2', 'cortante', 4), save('Sopro de fogo', '2d6', 'fogo', 'des', 12)] },
  'povo-lobo': { source: 'adaptado', base: 'Batedor', ac: 13, hpMax: 22, initMod: 2, saveMod: 2,
    actions: [atk('Lança', '1d6+2', 'perfurante', 4), atk('Mordida', '1d6+2', 'perfurante', 4)],
    notes: 'Faro e audição aguçados.' },
  tiefling: { source: 'adaptado', base: 'Plebeu', ac: 12, hpMax: 16, initMod: 2, saveMod: 2, resist: ['fogo'],
    actions: [atk('Adaga', '1d4+2', 'perfurante', 4), save('Repreensão infernal', '2d10', 'fogo', 'des', 12)] },
  aasimar: { source: 'adaptado', base: 'Guarda', ac: 15, hpMax: 20, initMod: 0, saveMod: 2, resist: ['necrotico', 'radiante'],
    actions: [atk('Espada longa', '1d8+2', 'cortante', 4), auto('Luz celestial', '1d6', 'radiante')],
    notes: 'Mãos curativas: cura 1d4 por nível, 1 vez ao dia.' },
  golias: { source: 'adaptado', base: 'Valentão', ac: 14, hpMax: 30, initMod: 0, saveMod: 2,
    actions: [atk('Martelo de guerra', '2d6+3', 'concussao', 5)],
    notes: 'Resistência da pedra: reduz um dano em 1d12+2, 1 vez por descanso.' },
  halfling: { source: 'adaptado', base: 'Plebeu', ac: 13, hpMax: 9, initMod: 3, saveMod: 2,
    actions: [atk('Funda', '1d4+2', 'concussao', 4), atk('Adaga', '1d4+2', 'perfurante', 4)],
    notes: 'Sortudo: rola de novo um 1 no d20.' },

  // ---------- Povos da fantasia ----------
  'alto-elfo': { source: 'adaptado', base: 'Guarda', ac: 15, hpMax: 22, initMod: 2, saveMod: 2,
    actions: [atk('Espada longa', '1d8+2', 'cortante', 4), atk('Raio de fogo', '1d10', 'fogo', 4)] },
  'alta-elfa': { source: 'adaptado', base: 'Batedor', ac: 14, hpMax: 22, initMod: 3, saveMod: 2,
    actions: [atk('Arco longo', '1d8+3', 'perfurante', 5), atk('Espada curta', '1d6+3', 'perfurante', 5)] },
  'elfo-negro': { source: 'srd', base: 'Drow', ac: 15, hpMax: 13, initMod: 2, saveMod: 2,
    actions: [atk('Espada curta', '1d6+2', 'perfurante', 4), atk('Besta de mão', '1d6+2', 'perfurante', 4)],
    notes: 'Sensível à luz do sol. Escuridão 1 vez ao dia.' },
  'elfa-negra': { source: 'adaptado', base: 'Drow', ac: 12, hpMax: 30, initMod: 2, saveMod: 3,
    actions: [atk('Raio arcano', '1d10', 'energia', 5), save('Toque das sombras', '3d6', 'necrotico', 'con', 13)],
    notes: 'Sensível à luz do sol. Escuridão 1 vez ao dia.' },
  anao: { source: 'adaptado', base: 'Guarda', ac: 18, hpMax: 30, initMod: 0, saveMod: 3, resist: ['veneno'],
    actions: [atk('Machado de batalha', '1d8+3', 'cortante', 5)] },
  gnomo: { source: 'adaptado', base: 'Plebeu', ac: 12, hpMax: 14, initMod: 2, saveMod: 2,
    actions: [atk('Besta leve', '1d8+2', 'perfurante', 4)],
    notes: 'Inventor: vantagem em testes de INT, SAB e CAR contra magia.' },
  fada: { source: 'srd', base: 'Sprite', ac: 15, hpMax: 10, initMod: 4, saveMod: 2,
    actions: [atk('Agulha', '1d4', 'perfurante', 6)], notes: 'Voa. Pode ficar invisível.' },
  sereia: { source: 'adaptado', base: 'Tritão', ac: 11, hpMax: 11, initMod: 1, saveMod: 1,
    actions: [atk('Lança', '1d6', 'perfurante', 2)],
    notes: 'Canto: quem ouvir faz teste de SAB CD 12 ou fica enfeitiçado.' },
  'elfa-sedutora': { source: 'adaptado', base: 'Nobre', ac: 12, hpMax: 18, initMod: 2, saveMod: 2,
    actions: [atk('Adaga', '1d4+2', 'perfurante', 4)],
    notes: 'Encantar: teste de SAB CD 13 ou fica enfeitiçado por 1 hora.' },

  // ---------- Realeza e nobreza ----------
  rei: { source: 'adaptado', base: 'Nobre', ac: 15, hpMax: 27, initMod: 1, saveMod: 2,
    actions: [atk('Rapieira', '1d8+1', 'perfurante', 3)], notes: 'Sempre com guardas por perto.' },
  rainha: { source: 'adaptado', base: 'Nobre', ac: 15, hpMax: 22, initMod: 1, saveMod: 2,
    actions: [atk('Adaga', '1d4+1', 'perfurante', 3)] },
  princesa: { source: 'srd', base: 'Nobre', ac: 15, hpMax: 9, initMod: 1, saveMod: 1,
    actions: [atk('Adaga', '1d4+1', 'perfurante', 3)] },
  aristocrata: { source: 'srd', base: 'Nobre', ac: 15, hpMax: 9, initMod: 1, saveMod: 1,
    actions: [atk('Rapieira', '1d8+1', 'perfurante', 3)] },
  atriz: { source: 'adaptado', base: 'Nobre', ac: 12, hpMax: 9, initMod: 2, saveMod: 1,
    actions: [atk('Adaga', '1d4+2', 'perfurante', 4)], notes: 'Engana e convence com facilidade (CAR +5).' },
  espadachim: { source: 'adaptado', base: 'Veterano', ac: 16, hpMax: 50, initMod: 4, saveMod: 3,
    actions: [atk('Rapieira', '1d8+4', 'perfurante', 6)], notes: 'Aparar: +2 na CA contra um ataque corpo a corpo.' },

  // ---------- Fé e magia ----------
  santo: { source: 'adaptado', base: 'Sacerdote', ac: 13, hpMax: 40, initMod: 0, saveMod: 4,
    actions: [save('Chama sagrada', '2d8', 'radiante', 'des', 14, 'none')],
    notes: 'Cura: Curar ferimentos em massa 3d8+4, 1 vez ao dia.' },
  paladina: { source: 'srd', base: 'Cavaleiro', ac: 18, hpMax: 52, initMod: 0, saveMod: 3,
    actions: [atk('Espada longa', '1d8+3', 'cortante', 5), auto('Golpe divino', '2d8', 'radiante')] },
  monge: { source: 'adaptado', base: 'Veterano', ac: 15, hpMax: 33, initMod: 3, saveMod: 3,
    actions: [atk('Golpe desarmado', '1d8+3', 'concussao', 5)], notes: 'Ataca duas vezes por turno.' },
  'elfa-arquimaga': { source: 'srd', base: 'Arquimago', ac: 12, hpMax: 99, initMod: 2, saveMod: 6,
    actions: [atk('Raio de fogo', '4d10', 'fogo', 9), save('Relâmpago', '8d6', 'eletrico', 'des', 17), save('Cone de frio', '8d8', 'frio', 'con', 17)],
    notes: 'Armadura arcana sobe a CA para 15. Vantagem contra magias.' },
  alquimista: { source: 'adaptado', base: 'Sacerdote', ac: 12, hpMax: 22, initMod: 1, saveMod: 3,
    actions: [atk('Frasco de ácido', '2d6', 'acido', 4), save('Bomba de alquimia', '3d6', 'fogo', 'des', 13)],
    notes: 'Carrega poções de cura (2d4+2).' },
  bruxa: { source: 'srd', base: 'Bruxa verde', ac: 17, hpMax: 82, initMod: 1, saveMod: 3,
    actions: [atk('Garras', '2d8+4', 'cortante', 6)], notes: 'Ilusões e imitar vozes. Fica invisível.' },

  // ---------- Cidade e campo ----------
  fazendeiro: { source: 'srd', base: 'Plebeu', ac: 10, hpMax: 4, initMod: 0, saveMod: 0, actions: [atk('Forcado', '1d6', 'perfurante', 2)] },
  pescador: { source: 'srd', base: 'Plebeu', ac: 10, hpMax: 4, initMod: 0, saveMod: 0, actions: [atk('Arpão', '1d6', 'perfurante', 2)] },
  ferreira: { source: 'srd', base: 'Valentão', ac: 12, hpMax: 32, initMod: 0, saveMod: 2, actions: [atk('Martelo', '1d6+2', 'concussao', 4)] },
  bardo: { source: 'adaptado', base: 'Espião', ac: 13, hpMax: 22, initMod: 2, saveMod: 2,
    actions: [atk('Rapieira', '1d8+2', 'perfurante', 4), save('Zombaria cruel', '1d6', 'psiquico', 'sab', 13, 'none')],
    notes: 'Inspiração: um aliado soma 1d6 num teste.' },
  taverneiro: { source: 'srd', base: 'Valentão', ac: 12, hpMax: 32, initMod: 0, saveMod: 2, actions: [atk('Porrete', '1d6+2', 'concussao', 4)] },
  garconete: { source: 'srd', base: 'Plebeu', ac: 10, hpMax: 4, initMod: 1, saveMod: 0, actions: [atk('Bandeja', '1d4', 'concussao', 2)] },
  curandeira: { source: 'srd', base: 'Acólito', ac: 10, hpMax: 11, initMod: 0, saveMod: 2,
    actions: [atk('Cajado', '1d6', 'concussao', 2)], notes: 'Cura: Curar ferimentos 1d8+2.' },
  mercador: { source: 'srd', base: 'Nobre', ac: 11, hpMax: 9, initMod: 0, saveMod: 1, actions: [atk('Adaga', '1d4', 'perfurante', 2)],
    notes: 'Sempre tem um guarda contratado por perto.' },
  vagabundo: { source: 'srd', base: 'Plebeu', ac: 10, hpMax: 4, initMod: 0, saveMod: 0, actions: [atk('Cajado', '1d4', 'concussao', 2)] },
  aldeao: { source: 'srd', base: 'Plebeu', ac: 10, hpMax: 4, initMod: 0, saveMod: 0, actions: [atk('Porrete', '1d4', 'concussao', 2)] },
  guarda: { source: 'srd', base: 'Guarda', ac: 16, hpMax: 11, initMod: 1, saveMod: 1, actions: [atk('Lança', '1d6+1', 'perfurante', 3)] },
  'mago-anciao': { source: 'srd', base: 'Mago', ac: 12, hpMax: 40, initMod: 2, saveMod: 3,
    actions: [atk('Raio de fogo', '2d10', 'fogo', 6), save('Bola de fogo', '8d6', 'fogo', 'des', 14)],
    notes: 'Armadura arcana sobe a CA para 15.' },
  cortesa: { source: 'adaptado', base: 'Nobre', ac: 12, hpMax: 9, initMod: 2, saveMod: 1, actions: [atk('Adaga', '1d4+2', 'perfurante', 4)],
    notes: 'Sabe de tudo o que acontece na cidade.' },
  cafajeste: { source: 'adaptado', base: 'Espião', ac: 12, hpMax: 27, initMod: 2, saveMod: 2, actions: [atk('Adaga', '1d4+2', 'perfurante', 4)],
    notes: 'Mente muito bem (CAR +5).' },

  // ---------- Fora da lei ----------
  bandido: { source: 'srd', base: 'Bandido', ac: 12, hpMax: 11, initMod: 1, saveMod: 0,
    actions: [atk('Cimitarra', '1d6+1', 'cortante', 3), atk('Besta leve', '1d8+1', 'perfurante', 3)] },
  'chefe-bandidos': { source: 'srd', base: 'Capitão bandido', ac: 15, hpMax: 52, initMod: 3, saveMod: 3,
    actions: [atk('Cimitarra', '1d6+3', 'cortante', 5), atk('Pistola', '1d10+3', 'perfurante', 5)], notes: 'Ataca duas vezes por turno.' },
  pirata: { source: 'adaptado', base: 'Bandido', ac: 14, hpMax: 22, initMod: 2, saveMod: 1,
    actions: [atk('Sabre', '1d6+2', 'cortante', 4), atk('Pistola', '1d10+2', 'perfurante', 4)] },
  'capitao-pirata': { source: 'adaptado', base: 'Capitão bandido', ac: 17, hpMax: 84, initMod: 3, saveMod: 4,
    actions: [atk('Sabre', '1d6+4', 'cortante', 6), atk('Pistola', '1d10+4', 'perfurante', 6)],
    notes: 'Ataca três vezes por turno. A tripulação luta até o fim por ele.' },

  // ---------- Animais ----------
  'cachorro-caramelo': { source: 'srd', base: 'Mastim', ac: 12, hpMax: 5, initMod: 2, saveMod: 0,
    actions: [atk('Mordida', '1d6+1', 'perfurante', 3)], notes: 'Faro aguçado. Leal até o fim.' },
  cavalo: { source: 'srd', base: 'Cavalo de montaria', ac: 10, hpMax: 13, initMod: 0, saveMod: 0,
    actions: [atk('Cascos', '1d8+3', 'concussao', 5)], notes: 'Anda 18 m (12 casas) por turno.' },
  lobo: { source: 'srd', base: 'Lobo', ac: 13, hpMax: 11, initMod: 2, saveMod: 0,
    actions: [atk('Mordida', '2d4+2', 'perfurante', 4)], notes: 'Vantagem se um aliado estiver ao lado do alvo.' },

  // ---------- Mortos-vivos ----------
  lich: { source: 'srd', base: 'Lich', ac: 17, hpMax: 135, initMod: 3, saveMod: 10,
    resist: ['frio', 'eletrico', 'necrotico'], immune: ['veneno'],
    actions: [atk('Toque paralisante', '3d6', 'frio', 12), save('Dedo da morte', '7d8+30', 'necrotico', 'con', 20), save('Bola de fogo', '8d6', 'fogo', 'des', 20)],
    notes: 'Volta em 1d10 dias se o filactério não for destruído.' },
  zumbi: { source: 'srd', base: 'Zumbi', ac: 8, hpMax: 22, initMod: -2, saveMod: 0, immune: ['veneno'],
    actions: [atk('Pancada', '1d6+1', 'concussao', 3)], notes: 'Teimosia de morto: com 0 PV, teste de CON para ficar com 1.' },
  espectro: { source: 'srd', base: 'Espectro', ac: 12, hpMax: 22, initMod: 2, saveMod: 0,
    resist: ['acido', 'frio', 'eletrico', 'fogo', 'trovejante'], immune: ['necrotico', 'veneno'],
    actions: [atk('Drenar vida', '3d6', 'necrotico', 4)], notes: 'Atravessa paredes. Sofre com a luz do sol.' },
  vampiro: { source: 'srd', base: 'Vampiro', ac: 16, hpMax: 144, initMod: 4, saveMod: 7, resist: ['necrotico'],
    actions: [atk('Golpe', '1d8+4', 'concussao', 9), atk('Mordida', '1d6+3d6+4', 'necrotico', 9)],
    notes: 'Regenera 20 PV por turno (não com dano radiante ou água corrente). Encanto: SAB CD 17.' },
  vampira: { source: 'srd', base: 'Vampiro', ac: 16, hpMax: 144, initMod: 4, saveMod: 7, resist: ['necrotico'],
    actions: [atk('Golpe', '1d8+4', 'concussao', 9), atk('Mordida', '1d6+3d6+4', 'necrotico', 9)],
    notes: 'Regenera 20 PV por turno (não com dano radiante ou água corrente). Encanto: SAB CD 17.' },
  esqueleto: { source: 'srd', base: 'Esqueleto', ac: 13, hpMax: 13, initMod: 2, saveMod: 0, immune: ['veneno'], vuln: ['concussao'],
    actions: [atk('Espada curta', '1d6+2', 'perfurante', 4), atk('Arco curto', '1d6+2', 'perfurante', 4)] },

  // ---------- Monstros ----------
  lobisomem: { source: 'srd', base: 'Lobisomem', ac: 12, hpMax: 58, initMod: 1, saveMod: 2,
    actions: [atk('Mordida', '1d8+2', 'perfurante', 4), atk('Garras', '2d4+2', 'cortante', 4)],
    notes: 'Armas comuns quase não ferem: prata e magia sim. A mordida pode passar a maldição.' },
  lamia: { source: 'srd', base: 'Lâmia', ac: 13, hpMax: 97, initMod: 1, saveMod: 2,
    actions: [atk('Garras', '2d10+3', 'cortante', 5), atk('Adaga', '1d4+3', 'perfurante', 5)],
    notes: 'Toque intoxicante: o alvo fica com desvantagem em SAB por 1 hora.' },
  ente: { source: 'srd', base: 'Treant', ac: 16, hpMax: 138, initMod: -1, saveMod: 4,
    resist: ['concussao', 'perfurante'], vuln: ['fogo'],
    actions: [atk('Pancada', '3d6+6', 'concussao', 10), atk('Arremessar pedra', '4d10+6', 'concussao', 10)],
    notes: 'Pode acordar duas árvores para lutarem ao lado dele.' },
  ogro: { source: 'srd', base: 'Ogro', ac: 11, hpMax: 59, initMod: -1, saveMod: 1,
    actions: [atk('Clava grande', '2d8+4', 'concussao', 6), atk('Azagaia', '2d6+4', 'perfurante', 6)] },
  kobold: { source: 'srd', base: 'Kobold', ac: 12, hpMax: 5, initMod: 2, saveMod: 0,
    actions: [atk('Adaga', '1d4+2', 'perfurante', 4), atk('Funda', '1d4+2', 'concussao', 4)],
    notes: 'Táticas de bando. Sofre com a luz do sol.' },
  gosma: { source: 'srd', base: 'Cubo gelatinoso', ac: 6, hpMax: 84, initMod: -4, saveMod: 0, immune: ['acido'],
    actions: [atk('Pseudópode', '3d6', 'acido', 4), save('Engolfar', '3d6', 'acido', 'des', 12, 'none')],
    notes: 'Quase transparente: difícil de ver parado.' },
  mimico: { source: 'srd', base: 'Mímico', ac: 12, hpMax: 58, initMod: 1, saveMod: 2, immune: ['acido'],
    actions: [atk('Pseudópode', '1d8+3', 'concussao', 5), atk('Mordida', '1d8+1d8+3', 'acido', 5)],
    notes: 'Parece um baú comum. Gruda em quem o tocar.' },
  sucubo: { source: 'adaptado', base: 'Súcubo', ac: 15, hpMax: 66, initMod: 3, saveMod: 4,
    resist: ['frio', 'fogo', 'eletrico', 'veneno'],
    actions: [atk('Garra', '1d6+3', 'cortante', 5), save('Beijo drenante', '5d10+5', 'psiquico', 'con', 15)],
    notes: 'Muda de forma. Encanto: SAB CD 15.' },
  goblin: { source: 'srd', base: 'Goblin', ac: 15, hpMax: 7, initMod: 2, saveMod: 0,
    actions: [atk('Cimitarra', '1d6+2', 'cortante', 4), atk('Arco curto', '1d6+2', 'perfurante', 4)],
    notes: 'Fuga ágil: esconde-se ou recua como ação bônus.' },
  orc: { source: 'srd', base: 'Orc', ac: 13, hpMax: 15, initMod: 1, saveMod: 1,
    actions: [atk('Machado grande', '1d12+3', 'cortante', 5), atk('Azagaia', '1d6+3', 'perfurante', 5)] },

  // ---------- Folclore brasileiro ----------
  curupira: { source: 'folclore', base: 'Dríade e batedor', ac: 15, hpMax: 45, initMod: 4, saveMod: 4,
    actions: [atk('Porrete', '1d8+4', 'concussao', 6), save('Assobio que confunde', '2d6', 'psiquico', 'sab', 14)],
    notes: 'Pés virados: os rastros levam para o lado errado. Protege a mata e os bichos.' },
  saci: { source: 'folclore', base: 'Duende travesso', ac: 14, hpMax: 27, initMod: 4, saveMod: 3,
    actions: [save('Redemoinho', '2d6', 'concussao', 'des', 13), atk('Peteleco', '1d4+2', 'concussao', 5)],
    notes: 'Some e aparece em outro redemoinho. Quem pegar o gorro manda nele.' },
  caipora: { source: 'folclore', base: 'Guardiã da mata', ac: 14, hpMax: 52, initMod: 3, saveMod: 4,
    actions: [atk('Lança', '1d8+4', 'perfurante', 6), atk('Investida do porco-do-mato', '2d6+3', 'perfurante', 6)],
    notes: 'Castiga quem caça demais. Gosta de fumo e de cachaça.' },
  iara: { source: 'folclore', base: 'Bruxa do mar', ac: 13, hpMax: 60, initMod: 2, saveMod: 4,
    actions: [save('Canto hipnótico', '2d8', 'psiquico', 'sab', 15), atk('Puxar para o fundo', '2d8+3', 'concussao', 6)],
    notes: 'Quem falhar no canto anda até a água.' },
  'comadre-fulozinha': { source: 'folclore', base: 'Dríade', ac: 15, hpMax: 30, initMod: 4, saveMod: 4,
    actions: [atk('Chicote de cipó', '1d6+4', 'cortante', 6)],
    notes: 'Faz o viajante se perder na mata. Trança crina de cavalo. Gosta de mingau e de fumo.' },
  naia: { source: 'folclore', base: 'Dríade', ac: 12, hpMax: 22, initMod: 2, saveMod: 3,
    actions: [auto('Luz da lua', '2d6', 'radiante')], notes: 'Virou a vitória-régia. Cura 2d8 de um aliado, 1 vez ao dia.' },
  boto: { source: 'folclore', base: 'Íncubo', ac: 13, hpMax: 45, initMod: 3, saveMod: 3,
    actions: [save('Encanto do boto', '2d6', 'psiquico', 'sab', 14, 'none'), atk('Golpe', '1d6+3', 'concussao', 5)],
    notes: 'Aparece nas festas, de chapéu para esconder o furo na cabeça. Volta a ser boto na água.' },
  mapinguari: { source: 'folclore', base: 'Ogro e troll', ac: 14, hpMax: 110, initMod: 0, saveMod: 4, resist: ['perfurante'],
    actions: [atk('Garras', '2d8+5', 'cortante', 8), atk('Boca da barriga', '3d10+5', 'perfurante', 8), save('Fedor', '2d6', 'veneno', 'con', 15)],
    notes: 'Só é ferido de verdade no umbigo (a boca): acerto crítico lá dobra o dano de novo.' },
  'mula-sem-cabeca': { source: 'folclore', base: 'Pesadelo', ac: 13, hpMax: 75, initMod: 2, saveMod: 3, immune: ['fogo'],
    actions: [atk('Coice', '2d8+4', 'concussao', 7), save('Fogo do pescoço', '4d6', 'fogo', 'des', 14)],
    notes: 'Tirar o freio de ferro desfaz a maldição.' },
  boitata: { source: 'folclore', base: 'Serpente de fogo', ac: 15, hpMax: 150, initMod: 2, saveMod: 5, immune: ['fogo'],
    actions: [atk('Mordida', '2d10+5', 'perfurante', 9), save('Rastro de fogo', '6d6', 'fogo', 'des', 16)],
    notes: 'Protege os campos de quem põe fogo na mata. Fechar os olhos protege do olhar.' },
  cuca: { source: 'folclore', base: 'Bruxa da noite', ac: 15, hpMax: 90, initMod: 1, saveMod: 4,
    actions: [atk('Garras', '2d6+4', 'cortante', 7), save('Feitiço de sono', '3d8', 'psiquico', 'sab', 15)],
    notes: 'Faz poções no caldeirão. Dorme uma noite a cada sete anos.' },
  'corpo-seco': { source: 'folclore', base: 'Carniçal', ac: 13, hpMax: 60, initMod: 1, saveMod: 2, immune: ['veneno'],
    actions: [atk('Garras', '2d6+3', 'cortante', 6), atk('Drenar vida', '2d8', 'necrotico', 6)],
    notes: 'Nem a terra quis: não pode ser enterrado.' },
  'matinta-pereira': { source: 'folclore', base: 'Bruxa da noite', ac: 13, hpMax: 55, initMod: 2, saveMod: 4,
    actions: [save('Assobio agourento', '3d6', 'psiquico', 'sab', 14), atk('Bicada da coruja', '1d6+3', 'perfurante', 5)],
    notes: 'Some se prometerem fumo ou café. Vira coruja à noite.' },

  // ---------- Dragões ----------
  'dragao-jovem': { source: 'srd', base: 'Dragão vermelho jovem', ac: 18, hpMax: 178, initMod: 0, saveMod: 4, immune: ['fogo'],
    actions: [atk('Mordida', '2d10+6', 'perfurante', 10), atk('Garra', '2d6+6', 'cortante', 10), save('Sopro de fogo', '16d6', 'fogo', 'des', 17)],
    notes: 'Sopro recarrega com 5 ou 6 no d6. Voa.' },
  'dragao-vermelho': { source: 'srd', base: 'Dragão vermelho ancião', ac: 22, hpMax: 546, initMod: 0, saveMod: 9, immune: ['fogo'],
    actions: [atk('Mordida', '2d10+10', 'perfurante', 17), atk('Garra', '2d6+10', 'cortante', 17), save('Sopro de fogo', '26d6', 'fogo', 'des', 24)],
    notes: 'Sopro recarrega com 5 ou 6 no d6. Presença aterradora: SAB CD 21. Ações lendárias.' },
  'dragao-dourado': { source: 'srd', base: 'Dragão dourado ancião', ac: 22, hpMax: 546, initMod: 2, saveMod: 9, immune: ['fogo'],
    actions: [atk('Mordida', '2d10+10', 'perfurante', 17), atk('Garra', '2d6+10', 'cortante', 17), save('Sopro de fogo', '13d10', 'fogo', 'des', 24)],
    notes: 'Bondoso e sábio. Pode tomar forma humana. Ações lendárias.' },
  'dragao-negro': { source: 'srd', base: 'Dragão negro ancião', ac: 22, hpMax: 367, initMod: 2, saveMod: 8, immune: ['acido'],
    actions: [atk('Mordida', '2d10+8', 'perfurante', 15), atk('Garra', '2d6+8', 'cortante', 15), save('Sopro de ácido', '15d8', 'acido', 'des', 22)],
    notes: 'Anfíbio: ataca de dentro do pântano. Ações lendárias.' },
  'dragao-azul': { source: 'srd', base: 'Dragão azul ancião', ac: 22, hpMax: 481, initMod: 0, saveMod: 9, immune: ['eletrico'],
    actions: [atk('Mordida', '2d10+9', 'perfurante', 16), atk('Garra', '2d6+9', 'cortante', 16), save('Sopro de raio', '16d10', 'eletrico', 'des', 23)],
    notes: 'Cava sob a areia do deserto. Ações lendárias.' },
  'dragao-prateado': { source: 'srd', base: 'Dragão prateado ancião', ac: 22, hpMax: 487, initMod: 0, saveMod: 9, immune: ['frio'],
    actions: [atk('Mordida', '2d10+10', 'perfurante', 17), atk('Garra', '2d6+10', 'cortante', 17), save('Sopro de gelo', '15d8', 'frio', 'con', 24)],
    notes: 'Gosta dos povos e costuma ajudar. Pode tomar forma humana. Ações lendárias.' },
  dracolich: { source: 'adaptado', base: 'Dragão azul ancião e lich', ac: 20, hpMax: 400, initMod: 0, saveMod: 9,
    resist: ['frio', 'eletrico'], immune: ['necrotico', 'veneno'],
    actions: [atk('Mordida', '2d10+9', 'perfurante', 16), atk('Garra', '2d6+9', 'cortante', 16), save('Sopro da morte', '15d8', 'necrotico', 'des', 22)],
    notes: 'Dragão morto-vivo preso a um filactério. Ações lendárias.' }
};

const SOURCE_LABEL = { srd: 'SRD 5e', adaptado: 'adaptado do SRD 5e', folclore: 'folclore brasileiro, criação da mesa' };

// Ficha pronta da peça (no formato de _createNpc / bestiário), ou null
export function npcSheetFor(pieceId) {
  const s = S[pieceId];
  if (!s) return null;
  const def = normalizeDefenses(s);
  const credit = `Base: ${s.base} (${SOURCE_LABEL[s.source]}).`;
  return {
    hpMax: s.hpMax,
    ac: def.ac,
    initMod: s.initMod || 0,
    saveMod: def.saveMod,
    resist: def.resist,
    immune: def.immune,
    vuln: def.vuln,
    actions: normalizeNpcActions(s.actions).map((a, i) => ({ ...a, id: `${pieceId}-${i}` })),
    notes: [s.notes, credit].filter(Boolean).join(' ').slice(0, 500),
    source: s.source
  };
}

export const NPC_SHEET_IDS = Object.keys(S);
