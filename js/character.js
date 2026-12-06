// Modelo do personagem: um formato só para a página "Meus personagens",
// para o arquivo exportado e para a ficha que vai à mesa.
// Só funções puras (sem Firebase nem DOM), testadas em tests/character.test.js.

export const ATTRIBUTES = [
  { key: 'for', label: 'FOR', name: 'Força' },
  { key: 'des', label: 'DES', name: 'Destreza' },
  { key: 'con', label: 'CON', name: 'Constituição' },
  { key: 'int', label: 'INT', name: 'Inteligência' },
  { key: 'sab', label: 'SAB', name: 'Sabedoria' },
  { key: 'car', label: 'CAR', name: 'Carisma' }
];

export const CLASSES = [
  'Aventureiro', 'Guerreiro', 'Mago', 'Ladino', 'Clérigo', 'Patrulheiro',
  'Bardo', 'Feiticeiro', 'Paladino', 'Bruxo'
];

// Tipos de dano do SRD 5.2.1, em português (chave sem acento -> nome)
export const DAMAGE_TYPES = {
  acido: 'Ácido', concussao: 'Concussão', cortante: 'Cortante', eletrico: 'Elétrico',
  energia: 'Energia', fogo: 'Fogo', frio: 'Frio', necrotico: 'Necrótico',
  perfurante: 'Perfurante', psiquico: 'Psíquico', radiante: 'Radiante',
  trovejante: 'Trovejante', veneno: 'Veneno'
};
const SPELL_RESOLVE = ['auto', 'attack', 'save'];
const SAVE_KEYS = ['for', 'des', 'con', 'int', 'sab', 'car'];

// Limites que valem em qualquer lugar: na página, no arquivo importado e na mesa.
// Evitam fichas absurdas (FOR 999) e textos enormes.
export const LIMITS = {
  attribute: [1, 30],
  level: [1, 20],
  hpMax: [1, 999],
  ac: [0, 40],
  mana: [0, 999],
  bonus: [-20, 30],
  quantity: [0, 99],
  listSize: 30,
  shortText: 40,
  longText: 300,
  notes: 2000
};

export const FILE_FORMAT = 'mesa-rpg-personagem';
export const FILE_VERSION = 1;

const DICE_RE = /^\d{0,2}d\d{1,3}([+-]\d{1,2})?$/i;

// Modificador de atributo da regra do D&D 5e (SRD): (valor − 10) ÷ 2, arredondado para baixo
export const modifier = (value) => Math.floor(((Number(value) || 10) - 10) / 2);
export const formatMod = (mod) => (mod >= 0 ? `+${mod}` : `${mod}`);

// Junta dado e bônus numa notação só: ('1d6', 2) -> '1d6+2'; ('1d6+1', 2) -> '1d6+3'.
// Sem dado válido, devolve '' (a ação não rola nada).
export function rollNotation(diceText, bonus = 0) {
  const m = String(diceText || '').replace(/\s+/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) return '';
  const total = (parseInt(m[3]) || 0) + (Math.trunc(Number(bonus)) || 0);
  return `${m[1] || 1}d${m[2]}${total ? (total > 0 ? `+${total}` : `${total}`) : ''}`;
}

const clamp = (value, [min, max], fallback) => {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const text = (value, max, fallback = '') =>
  (typeof value === 'string' ? value.trim().slice(0, max) : fallback);
const dice = (value) => {
  const d = text(value, 12).replace(/\s+/g, '');
  return DICE_RE.test(d) ? d.toLowerCase() : '';
};
const avatar = (url) => {
  const u = text(url, 500);
  return /^https:\/\//i.test(u) || /^\/(?![\/\\])/.test(u) ? u : '';
};
let idSeq = 0;
const newId = (prefix) => `${prefix}_${Date.now().toString(36)}${(idSeq++).toString(36)}`;
const list = (value) => (Array.isArray(value) ? value.slice(0, LIMITS.listSize) : []);

export function blankCharacter() {
  return normalizeCharacter({
    name: 'Novo aventureiro',
    attacks: [{ name: 'Ataque básico', dice: '1d6', bonus: 0, description: 'Um golpe simples.' }],
    items: [{ name: 'Poção de Cura', effect: '+2d4+2 HP', quantity: 2 }]
  });
}

// Recebe qualquer coisa (ficha antiga, arquivo editado à mão, formulário)
// e devolve um personagem completo e dentro dos limites.
export function normalizeCharacter(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const attrsIn = src.attributes && typeof src.attributes === 'object' ? src.attributes : {};
  const attributes = Object.fromEntries(
    ATTRIBUTES.map(({ key }) => [key, clamp(attrsIn[key], LIMITS.attribute, 10)])
  );
  const hpMax = clamp(src.hpMax, LIMITS.hpMax, 20);
  const res = src.resources && typeof src.resources === 'object' ? src.resources : {};
  const manaMax = clamp(res.manaMax ?? res.mana, LIMITS.mana, 10);

  return {
    id: text(src.id, 60) || newId('pc'),
    name: text(src.name, LIMITS.shortText) || 'Sem nome',
    class: text(src.class, LIMITS.shortText) || 'Aventureiro',
    race: text(src.race, LIMITS.shortText),
    level: clamp(src.level, LIMITS.level, 1),
    avatarUrl: avatar(src.avatarUrl),
    bio: text(src.bio, LIMITS.longText),
    attributes,
    ac: clamp(src.ac, LIMITS.ac, 10 + modifier(attributes.des)),
    hpMax,
    hp: clamp(src.hp ?? hpMax, [0, hpMax], hpMax),
    resources: {
      manaMax,
      mana: clamp(res.mana ?? manaMax, [0, manaMax], manaMax),
      stamina: clamp(res.stamina, LIMITS.mana, 10)
    },
    attacks: list(src.attacks).map(a => ({
      id: text(a?.id, 60) || newId('atk'),
      name: text(a?.name, LIMITS.shortText) || 'Ataque',
      dice: dice(a?.dice) || '1d4',
      bonus: clamp(a?.bonus, LIMITS.bonus, 0),
      // Bônus para acertar; vazio = automático (proficiência + FOR ou DES)
      toHit: a?.toHit === '' || a?.toHit == null ? null : clamp(a.toHit, LIMITS.bonus, null),
      damageType: DAMAGE_TYPES[a?.damageType] ? a.damageType : '',
      description: text(a?.description, LIMITS.longText)
    })),
    spells: list(src.spells).map(s => ({
      id: text(s?.id, 60) || newId('spell'),
      name: text(s?.name, LIMITS.shortText) || 'Magia',
      dice: dice(s?.dice),
      manaCost: clamp(s?.manaCost, LIMITS.mana, 0),
      // Como chega no alvo: acerta sempre, jogada de ataque ou teste de resistência
      resolve: SPELL_RESOLVE.includes(s?.resolve) ? s.resolve : 'auto',
      save: SAVE_KEYS.includes(s?.save) ? s.save : 'des',
      onSave: s?.onSave === 'none' ? 'none' : 'half',
      damageType: DAMAGE_TYPES[s?.damageType] ? s.damageType : '',
      description: text(s?.description, LIMITS.longText)
    })),
    items: list(src.items).map(i => ({
      id: text(i?.id, 60) || newId('item'),
      name: text(i?.name, LIMITS.shortText) || 'Item',
      effect: text(i?.effect, LIMITS.shortText * 2),
      quantity: clamp(i?.quantity, LIMITS.quantity, 1)
    })),
    notes: text(src.notes, LIMITS.notes)
  };
}

// ---------- Arquivo (.json) para guardar no aparelho e levar a outra mesa ----------

export function toFile(character) {
  const { id, ...data } = normalizeCharacter(character);
  return JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, character: { id, ...data } }, null, 2);
}

export function fromFile(textContent) {
  let parsed;
  try {
    parsed = JSON.parse(textContent);
  } catch {
    throw new Error('O arquivo não é um personagem da Mesa RPG (JSON inválido).');
  }
  if (parsed?.format !== FILE_FORMAT || !parsed.character) {
    throw new Error('O arquivo não é um personagem da Mesa RPG.');
  }
  // Ao importar, o personagem ganha um id novo: não sobrescreve um existente
  const { id, ...data } = parsed.character;
  return normalizeCharacter(data);
}

export function fileName(character) {
  const slug = String(character.name || 'personagem')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'personagem'}.mesa-rpg.json`;
}

// ---------- Ida e volta entre o personagem salvo e a ficha da mesa ----------

// Ficha que vai para sheets/{sala}/players/{uid}. "reviewed" = o mestre conferiu.
export function toRoomSheet(character) {
  const c = normalizeCharacter(character);
  const { id, ...data } = c;
  return { ...data, characterId: id, status: [], conditions: [], reviewed: false };
}

// Depois da sessão: o progresso (nível, itens, vida) volta para o personagem salvo
export function fromRoomSheet(sheet, characterId) {
  return normalizeCharacter({ ...sheet, id: characterId || sheet?.characterId });
}

// ---------- Registro de alterações (para o mestre ver quem mexeu na ficha) ----------

const byName = (arr) => new Map((arr || []).map(x => [x.name, x]));
const describeAbility = (a) => `${a.dice || '—'}${a.bonus ? formatMod(a.bonus) : ''}${a.manaCost ? ` · ${a.manaCost} mana` : ''}`;

// Lista legível do que mudou na "construção" do personagem. Vida atual,
// mana gasta e itens consumidos não entram: isso é jogo, não edição.
export function describeChanges(before, after) {
  if (!before || !after) return [];
  const a = normalizeCharacter(before);
  const b = normalizeCharacter(after);
  const out = [];
  const field = (label, x, y) => { if (x !== y) out.push(`${label} ${x || '—'} → ${y || '—'}`); };

  field('Nome', a.name, b.name);
  field('Classe', a.class, b.class);
  field('Nível', a.level, b.level);
  field('Vida máx.', a.hpMax, b.hpMax);
  field('CA', a.ac, b.ac);
  field('Mana máx.', a.resources.manaMax, b.resources.manaMax);
  ATTRIBUTES.forEach(({ key, label }) => field(label, a.attributes[key], b.attributes[key]));

  [['attacks', 'ataque'], ['spells', 'magia']].forEach(([listKey, word]) => {
    const old = byName(a[listKey]);
    const now = byName(b[listKey]);
    now.forEach((x, name) => {
      const prev = old.get(name);
      if (!prev) out.push(`${word} novo: ${name} (${describeAbility(x)})`);
      else if (describeAbility(prev) !== describeAbility(x)) out.push(`${word} ${name}: ${describeAbility(prev)} → ${describeAbility(x)}`);
    });
    old.forEach((_, name) => { if (!now.has(name)) out.push(`${word} removido: ${name}`); });
  });

  const oldItems = byName(a.items);
  byName(b.items).forEach((x, name) => {
    const prev = oldItems.get(name);
    if (!prev) out.push(`item novo: ${name} ×${x.quantity}`);
    else if (x.quantity > prev.quantity) out.push(`${name} ×${prev.quantity} → ×${x.quantity}`);
  });

  return out;
}
