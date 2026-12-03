// Núcleo dos dados: lê a notação, rola e descreve o resultado.
// Funções puras (o sorteio pode ser trocado nos testes): tests/dice-core.test.js.
//
// Notação aceita: "d20", "2d6+3", "1d20+1d4+3", "4d6 - 2" (até 10 termos).
// Vantagem/desvantagem (regra do D&D 5e): rola dois d20 e fica com o maior/menor.

const LIMITS = { terms: 10, count: 50, sides: [2, 1000], modifier: 1000 };

export const MODES = {
  normal: 'Normal',
  adv: 'Vantagem',
  dis: 'Desvantagem'
};

export function parseExpression(expr) {
  const clean = String(expr ?? '').toLowerCase().replace(/\s+/g, '');
  if (!clean || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(clean)) {
    throw new Error(`Notação inválida: "${expr}". Exemplos: d20, 2d6+3, 1d20+1d4.`);
  }
  const terms = clean.match(/[+-]?(\d*d\d+|\d+)/g);
  if (terms.length > LIMITS.terms) throw new Error(`Use no máximo ${LIMITS.terms} termos.`);

  const dice = [];
  let modifier = 0;
  for (const raw of terms) {
    const sign = raw.startsWith('-') ? -1 : 1;
    const body = raw.replace(/^[+-]/, '');
    if (body.includes('d')) {
      const [c, s] = body.split('d');
      const count = c === '' ? 1 : parseInt(c, 10);
      const sides = parseInt(s, 10);
      if (count < 1 || count > LIMITS.count) throw new Error(`Role de 1 a ${LIMITS.count} dados por termo.`);
      if (sides < LIMITS.sides[0] || sides > LIMITS.sides[1]) throw new Error(`Dados de ${LIMITS.sides[0]} a ${LIMITS.sides[1]} lados.`);
      dice.push({ count, sides, sign });
    } else {
      modifier += sign * parseInt(body, 10);
    }
  }
  if (Math.abs(modifier) > LIMITS.modifier) throw new Error('Modificador grande demais.');
  return { dice, modifier };
}

// Forma canônica: "1d20+1d4+3"
export function formatNotation({ dice, modifier }) {
  const parts = dice.map((d, i) => `${d.sign < 0 ? '-' : i ? '+' : ''}${d.count}d${d.sides}`);
  if (modifier) parts.push(`${modifier > 0 && parts.length ? '+' : ''}${modifier}`);
  return parts.join('') || '0';
}

const rollDie = (sides, rng) => Math.floor(rng() * sides) + 1;

export function rollExpression(expr, { mode = 'normal', rng = Math.random } = {}) {
  const parsed = parseExpression(expr);
  // Vantagem/desvantagem só vale para o primeiro "1d20" da expressão
  const advIndex = mode === 'normal' ? -1 : parsed.dice.findIndex(d => d.count === 1 && d.sides === 20);
  const appliedMode = advIndex >= 0 ? mode : 'normal';

  const groups = parsed.dice.map((d, i) => {
    if (i === advIndex) {
      const pair = [rollDie(20, rng), rollDie(20, rng)];
      const keep = mode === 'adv' ? Math.max(...pair) : Math.min(...pair);
      const dropped = pair[0] === keep ? pair[1] : pair[0];
      return { ...d, rolls: [keep], dropped: [dropped] };
    }
    return { ...d, rolls: Array.from({ length: d.count }, () => rollDie(d.sides, rng)), dropped: [] };
  });

  const total = groups.reduce((sum, g) => sum + g.sign * g.rolls.reduce((a, b) => a + b, 0), 0) + parsed.modifier;

  // "Natural" = o valor do d20 que conta, quando a rolagem tem exatamente um d20
  const d20s = groups.filter(g => g.sides === 20 && g.count === 1);
  const natural = d20s.length === 1 ? d20s[0].rolls[0] : null;

  return {
    notation: formatNotation(parsed),
    mode: appliedMode,
    groups,
    modifier: parsed.modifier,
    total,
    natural,
    isCritical: natural === 20,
    isFumble: natural === 1
  };
}

// Texto curto para o chat e para a tela: "d20 [17 | 4] +3 = 20"
export function describeRoll(r) {
  const groups = r.groups.map((g, i) => {
    const sign = g.sign < 0 ? '- ' : i ? '+ ' : '';
    const kept = g.rolls.join(', ');
    const shown = g.dropped.length ? `${kept} | ${g.dropped.join(', ')}` : kept;
    return `${sign}${g.count}d${g.sides} [${shown}]`;
  });
  const mod = r.modifier ? ` ${r.modifier > 0 ? '+' : '-'} ${Math.abs(r.modifier)}` : '';
  const mode = r.mode !== 'normal' ? ` (${MODES[r.mode].toLowerCase()})` : '';
  const tag = r.isCritical ? ' CRÍTICO!' : r.isFumble ? ' FALHA CRÍTICA!' : '';
  return `${groups.join(' ')}${mod} = ${r.total}${mode}${tag}`;
}

// Comando do chat: "/r 2d6+3", "/r d20+5 vant Furtividade", "/r d20 desv"
export function parseRollCommand(text) {
  const m = String(text || '').trim().match(/^\/(?:r|rolar)\s+(\S+)(?:\s+(.*))?$/i);
  if (!m) return null;
  let rest = (m[2] || '').trim();
  let mode = 'normal';
  const modeMatch = rest.match(/^(vant(?:agem)?|adv|desv(?:antagem)?|dis)\b\s*/i);
  if (modeMatch) {
    mode = /^(vant|adv)/i.test(modeMatch[1]) ? 'adv' : 'dis';
    rest = rest.slice(modeMatch[0].length);
  }
  return { expr: m[1], mode, context: rest.slice(0, 60) };
}
