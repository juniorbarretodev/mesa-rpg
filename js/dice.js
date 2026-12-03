import { SoundManager } from './sounds.js';

import { parseExpression, rollExpression, describeRoll } from './dice-core.js';

export const DiceSystem = {
  // Mantido por compatibilidade: devolve o primeiro dado e o modificador total
  parse(notation) {
    const { dice, modifier } = parseExpression(notation);
    return { count: dice[0]?.count || 0, sides: dice[0]?.sides || 20, modifier };
  },

  rollSingle(sides) {
    return Math.floor(Math.random() * sides) + 1;
  },

  // Aceita notação completa (1d20+1d4+3) e { mode: 'adv' | 'dis' }.
  // "results" (todos os dados que contam) continua existindo para o código antigo.
  roll(notation, { mode = 'normal' } = {}) {
    const r = rollExpression(notation, { mode });
    return { ...r, results: r.groups.flatMap(g => g.rolls) };
  },

  async rollWithAnimation(notation, container, options = {}) {
    const { animate = true, sound = true } = options;
    const result = this.roll(notation, { mode: options.mode });

    if (animate && container) {
      if (sound) SoundManager.play('dados/rolar');
      await this.animate(container, notation);
      if (sound) SoundManager.playRollResult(result);
    } else if (sound) {
      SoundManager.playRoll(result);
    }

    return result;
  },

  async animate(container, notation) {
    const { sides } = this.parse(notation);
    const animationDuration = 1500;
    const intervalTime = 80;
    const iterations = animationDuration / intervalTime;
    
    container.classList.add('dice-rolling');
    
    for (let i = 0; i < iterations; i++) {
      container.textContent = this.rollSingle(sides);
      await new Promise(resolve => setTimeout(resolve, intervalTime));
    }
    
    container.classList.remove('dice-rolling');
  },

  // Mantido por compatibilidade: os sons agora passam pelo SoundManager.
  playSound(phase) {
    const ids = { roll: 'dados/rolar', land: 'dados/cair', crit: 'dados/critico', fail: 'dados/falha' };
    if (ids[phase]) SoundManager.play(ids[phase]);
  },

  formatResult(rollResult) {
    if (rollResult?.groups) return describeRoll(rollResult);
    // Formato antigo (sem grupos)
    let text = (rollResult.results || []).join(' + ');
    if (rollResult.modifier) text += rollResult.modifier > 0 ? ` + ${rollResult.modifier}` : ` - ${Math.abs(rollResult.modifier)}`;
    return `${text} = ${rollResult.total}`;
  }
};
