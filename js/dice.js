import { SoundManager } from './sounds.js';

export const DiceSystem = {
  parse(notation) {
    const match = String(notation).replace(/\s+/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
    if (!match) throw new Error(`Notação inválida: ${notation}`);
    
    return {
      count: parseInt(match[1]) || 1, // "d20" vale como "1d20"
      sides: parseInt(match[2]),
      modifier: match[3] ? parseInt(match[3]) : 0
    };
  },

  rollSingle(sides) {
    return Math.floor(Math.random() * sides) + 1;
  },

  roll(notation) {
    const { count, sides, modifier } = this.parse(notation);
    const results = [];
    
    for (let i = 0; i < count; i++) {
      results.push(this.rollSingle(sides));
    }
    
    const total = results.reduce((sum, val) => sum + val, 0) + modifier;
    
    return {
      results,
      modifier,
      total,
      notation,
      isCritical: results.every(r => r === sides),
      isFumble: results.every(r => r === 1)
    };
  },

  async rollWithAnimation(notation, container, options = {}) {
    const { animate = true, sound = true } = options;
    const result = this.roll(notation);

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
    let text = rollResult.results.join(' + ');
    if (rollResult.modifier !== 0) {
      text += rollResult.modifier > 0 ? ` + ${rollResult.modifier}` : ` - ${Math.abs(rollResult.modifier)}`;
    }
    text += ` = ${rollResult.total}`;
    
    if (rollResult.isCritical) text += ' CRÍTICO!';
    if (rollResult.isFumble) text += ' FALHA CRÍTICA!';
    
    return text;
  }
};
