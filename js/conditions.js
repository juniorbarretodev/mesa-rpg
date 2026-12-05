// Condições do D&D 5e (regras de 2024), resumidas em português.
//
// Fonte: System Reference Document 5.2.1, seção "Rules Glossary" (condições).
// O texto abaixo é uma tradução livre e resumida feita para este projeto: não é
// o texto oficial. A licença CC-BY-4.0 pede a atribuição em SRD_ATTRIBUTION,
// que aparece na aba "Regras" do livro do mestre e no README.

export const SRD_ATTRIBUTION =
  'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") ' +
  'by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. ' +
  'The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, ' +
  'available at https://creativecommons.org/licenses/by/4.0/legalcode.';

export const SRD_CHANGES = 'Texto traduzido para o português e resumido; não é a redação oficial.';

// icon: nome do arquivo em public/img/ui/status (quando o kit tem um que combine)
export const CONDITIONS = [
  {
    id: 'cego', name: 'Cego', en: 'Blinded', icon: null,
    rules: [
      'Não enxerga e falha em testes que dependem da visão.',
      'Ataques contra ele têm vantagem; os ataques dele têm desvantagem.'
    ]
  },
  {
    id: 'enfeiticado', name: 'Enfeitiçado', en: 'Charmed', icon: null,
    rules: [
      'Não ataca quem o enfeitiçou nem o escolhe como alvo de efeitos nocivos.',
      'Quem o enfeitiçou tem vantagem em testes para interagir socialmente com ele.'
    ]
  },
  {
    id: 'surdo', name: 'Surdo', en: 'Deafened', icon: null,
    rules: ['Não ouve e falha em testes que dependem da audição.']
  },
  {
    id: 'exaustao', name: 'Exaustão', en: 'Exhaustion', icon: null, levels: 6,
    rules: [
      'Acumula de 1 a 6 níveis. Cada nível tira 2 dos testes de d20 e 1,5 m (5 pés) do deslocamento.',
      'No nível 6, a criatura morre.',
      'Um descanso longo tira 1 nível.'
    ]
  },
  {
    id: 'amedrontado', name: 'Amedrontado', en: 'Frightened', icon: null,
    rules: [
      'Desvantagem em testes de atributo e ataques enquanto vê a fonte do medo.',
      'Não se aproxima da fonte do medo por vontade própria.'
    ]
  },
  {
    id: 'agarrado', name: 'Agarrado', en: 'Grappled', icon: null,
    rules: [
      'Deslocamento 0.',
      'Desvantagem em ataques contra alvos que não sejam quem o agarra.',
      'Quem o agarra pode arrastá-lo, gastando deslocamento extra.'
    ]
  },
  {
    id: 'incapacitado', name: 'Incapacitado', en: 'Incapacitated', icon: null,
    rules: [
      'Não age, nem com ação bônus ou reação, e perde a concentração.',
      'Não fala.',
      'Se estiver assim ao rolar iniciativa, rola com desvantagem.'
    ]
  },
  {
    id: 'invisivel', name: 'Invisível', en: 'Invisible', icon: 'invisivel',
    rules: [
      'Vantagem na iniciativa.',
      'Não é afetado por nada que exija vê-lo, a menos que quem causa o efeito consiga vê-lo.',
      'Ataques contra ele têm desvantagem; os ataques dele têm vantagem (se o alvo não o vê).'
    ]
  },
  {
    id: 'paralisado', name: 'Paralisado', en: 'Paralyzed', icon: 'congelado',
    rules: [
      'Incapacitado e com deslocamento 0.',
      'Falha nos testes de resistência de Força e Destreza.',
      'Ataques contra ele têm vantagem; acerto a até 1,5 m é crítico.'
    ]
  },
  {
    id: 'petrificado', name: 'Petrificado', en: 'Petrified', icon: null,
    rules: [
      'Vira pedra (ou outro material inanimado) junto com o que veste e carrega.',
      'Incapacitado, deslocamento 0, falha em resistência de Força e Destreza.',
      'Ataques contra ele têm vantagem. Resistência a todo dano e imune à condição Envenenado.'
    ]
  },
  {
    id: 'envenenado', name: 'Envenenado', en: 'Poisoned', icon: 'veneno',
    rules: ['Desvantagem em ataques e testes de atributo.']
  },
  {
    id: 'caido', name: 'Caído', en: 'Prone', icon: null,
    rules: [
      'Só rasteja ou gasta metade do deslocamento para se levantar.',
      'Desvantagem nos próprios ataques.',
      'Ataques contra ele têm vantagem a até 1,5 m e desvantagem de mais longe.'
    ]
  },
  {
    id: 'contido', name: 'Contido', en: 'Restrained', icon: null,
    rules: [
      'Deslocamento 0.',
      'Ataques contra ele têm vantagem; os ataques dele têm desvantagem.',
      'Desvantagem em resistência de Destreza.'
    ]
  },
  {
    id: 'atordoado', name: 'Atordoado', en: 'Stunned', icon: 'atordoado',
    rules: [
      'Incapacitado.',
      'Falha nos testes de resistência de Força e Destreza.',
      'Ataques contra ele têm vantagem.'
    ]
  },
  {
    id: 'inconsciente', name: 'Inconsciente', en: 'Unconscious', icon: null,
    rules: [
      'Incapacitado e caído; larga o que segura e não percebe o que acontece em volta.',
      'Deslocamento 0 e falha em resistência de Força e Destreza.',
      'Ataques contra ele têm vantagem; acerto a até 1,5 m é crítico.'
    ]
  }
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Nomes antigos do portal que correspondem a uma condição oficial
const ALIASES = { paralizado: 'paralisado', assustado: 'amedrontado', abracado: 'agarrado', blinded: 'cego' };

export function findCondition(name) {
  const key = norm(name);
  const id = ALIASES[key] || key;
  return CONDITIONS.find(c => c.id === id || norm(c.en) === key) || null;
}

// Busca por nome (pt ou en) ou por palavra das regras
export function searchConditions(query) {
  const q = norm(query);
  if (!q) return CONDITIONS;
  return CONDITIONS.filter(c =>
    norm(c.name).includes(q) || norm(c.en).includes(q) || c.rules.some(r => norm(r).includes(q))
  );
}
