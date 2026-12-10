// Formulário de edição do personagem. O mesmo componente serve à página
// "Meus personagens" e à ficha dentro da mesa.
//
//   const editor = mountCharacterEditor(container, personagem, { onChange });
//   editor.value()   -> personagem normalizado
//   editor.set(c)    -> troca o personagem exibido

import { ATTRIBUTES, CLASSES, LIMITS, DAMAGE_TYPES, modifier, formatMod, normalizeCharacter } from './character.js';
import { weaponAttackBonus, spellAttackBonus, spellSaveDC, RESOLVE_LABEL, SAVE_ABILITIES } from './rules5e.js';

const DAMAGE_OPTIONS = [['', '—'], ...Object.entries(DAMAGE_TYPES)];
import { escapeHtml, safeImageUrl } from './utils.js';
import { heroPortraitForClass } from './assets.js';
import { uploadImage, AVATAR_SIDE } from './upload.js';

const LISTS = {
  attacks: {
    title: 'Ataques', add: '+ Ataque',
    blank: () => ({ name: 'Novo ataque', dice: '1d6', bonus: 0, toHit: null, damageType: 'cortante', description: '' }),
    cols: [
      { key: 'name', label: 'Nome', type: 'text', max: LIMITS.shortText, cls: 'w-name' },
      { key: 'dice', label: 'Dano', type: 'text', max: 12, cls: 'w-dice', placeholder: '1d8' },
      { key: 'bonus', label: '+ no dano', type: 'number', cls: 'w-num' },
      { key: 'toHit', label: 'Acerto', type: 'number', cls: 'w-num',
        placeholder: (c, row) => `+${weaponAttackBonus(c, { ...row, toHit: null })}`,
        title: 'Bônus na jogada de ataque (d20 + isto contra a CA). Vazio: proficiência + Força ou Destreza.' },
      { key: 'damageType', label: 'Tipo', type: 'select', options: DAMAGE_OPTIONS, cls: 'w-type' },
      { key: 'description', label: 'Descrição', type: 'text', max: LIMITS.longText, cls: 'w-desc' }
    ]
  },
  spells: {
    title: 'Magias', add: '+ Magia',
    blank: () => ({ name: 'Nova magia', dice: '1d8', manaCost: 1, resolve: 'attack', save: 'des', onSave: 'half', damageType: '', description: '' }),
    cols: [
      { key: 'name', label: 'Nome', type: 'text', max: LIMITS.shortText, cls: 'w-name' },
      { key: 'dice', label: 'Dados', type: 'text', max: 12, cls: 'w-dice', placeholder: '2d6' },
      { key: 'manaCost', label: 'Mana', type: 'number', cls: 'w-num' },
      { key: 'resolve', label: 'Como acerta', type: 'select', cls: 'w-resolve', rerender: true,
        options: Object.entries(RESOLVE_LABEL),
        hint: (c, row) => row.resolve === 'attack' ? `d20 +${spellAttackBonus(c)} contra a CA`
          : row.resolve === 'save' ? `o alvo rola contra CD ${spellSaveDC(c)}` : 'o dano entra direto' },
      { key: 'save', label: 'Resistência', type: 'select', cls: 'w-save', when: (row) => row.resolve === 'save',
        options: Object.entries(SAVE_ABILITIES).map(([k, v]) => [k, k === 'des' ? `${v} (esquivar)` : v]) },
      { key: 'onSave', label: 'Se resistir', type: 'select', cls: 'w-type', when: (row) => row.resolve === 'save',
        options: [['half', 'Leva metade'], ['none', 'Não leva nada']] },
      { key: 'damageType', label: 'Tipo', type: 'select', options: DAMAGE_OPTIONS, cls: 'w-type' },
      { key: 'description', label: 'Descrição', type: 'text', max: LIMITS.longText, cls: 'w-desc' }
    ]
  },
  items: {
    title: 'Itens', add: '+ Item',
    blank: () => ({ name: 'Novo item', effect: '', quantity: 1 }),
    cols: [
      { key: 'name', label: 'Nome', type: 'text', max: LIMITS.shortText, cls: 'w-name' },
      { key: 'effect', label: 'Efeito (ex.: +2d4 HP)', type: 'text', max: 80, cls: 'w-desc' },
      { key: 'quantity', label: 'Qtd.', type: 'number', cls: 'w-num' }
    ]
  }
};

const val = (v) => escapeHtml(v ?? '');

function portrait(c) {
  return safeImageUrl(c.avatarUrl) || heroPortraitForClass(c.class);
}

function listHtml(c, key) {
  const def = LISTS[key];
  const rows = c[key].map((row, i) => `
    <div class="ce-row ce-row-${key}" role="group" aria-label="${def.title} ${i + 1}">
      ${def.cols.filter(col => !col.when || col.when(row)).map(col => {
        const data = `data-list="${key}" data-index="${i}" data-key="${col.key}"${col.rerender ? ' data-rerender' : ''}`;
        const placeholder = typeof col.placeholder === 'function' ? col.placeholder(c, row) : col.placeholder;
        const field = col.type === 'select'
          ? `<select class="input" ${data}>${col.options.map(([v, label]) => `<option value="${val(v)}" ${String(row[col.key] ?? '') === v ? 'selected' : ''}>${val(label)}</option>`).join('')}</select>`
          : `<input class="input" type="${col.type}" ${data} value="${val(row[col.key])}" ${col.max ? `maxlength="${col.max}"` : ''} ${placeholder ? `placeholder="${val(placeholder)}"` : ''}>`;
        return `
        <label class="ce-cell ${col.cls}"${col.title ? ` title="${val(col.title)}"` : ''}>
          <span>${col.label}</span>
          ${field}
          ${col.hint ? `<small class="ce-hint-inline">${val(col.hint(c, row))}</small>` : ''}
        </label>`;
      }).join('')}
      <button type="button" class="btn btn-xs btn-danger ce-del" data-remove="${key}" data-index="${i}" aria-label="Remover">×</button>
    </div>`).join('');
  return `
    <section class="ce-block">
      <div class="ce-block-head">
        <h3 class="panel-title">${def.title}</h3>
        <button type="button" class="btn btn-xs btn-secondary" data-add="${key}" ${c[key].length >= LIMITS.listSize ? 'disabled' : ''}>${def.add}</button>
      </div>
      ${rows || '<p class="text-muted ce-empty">Nada ainda.</p>'}
    </section>`;
}

function formHtml(c) {
  return `
    <section class="ce-block ce-identity">
      <div class="ce-photo">
        <img src="${portrait(c)}" alt="Foto de ${val(c.name)}" class="pixel" id="cePhoto">
        <label class="btn btn-xs btn-secondary">Trocar foto
          <input type="file" accept="image/*" id="ceFile" hidden>
        </label>
        ${c.avatarUrl ? '<button type="button" class="btn btn-xs btn-secondary" id="ceClearPhoto">Usar retrato da classe</button>' : ''}
        <small id="cePhotoMsg" class="text-muted" aria-live="polite"></small>
      </div>
      <div class="ce-fields">
        <label class="ce-cell ce-wide"><span>Nome</span>
          <input class="input" data-field="name" value="${val(c.name)}" maxlength="${LIMITS.shortText}"></label>
        <label class="ce-cell"><span>Classe</span>
          <select class="input" data-field="class">
            ${[...new Set([...CLASSES, c.class])].map(k => `<option ${k === c.class ? 'selected' : ''}>${val(k)}</option>`).join('')}
          </select></label>
        <label class="ce-cell"><span>Raça</span>
          <input class="input" data-field="race" value="${val(c.race)}" maxlength="${LIMITS.shortText}" placeholder="Humano, Elfo..."></label>
        <label class="ce-cell ce-num"><span>Nível</span>
          <input class="input" type="number" data-field="level" value="${c.level}" min="1" max="20"></label>
      </div>
    </section>

    <section class="ce-block">
      <h3 class="panel-title">Atributos</h3>
      <div class="ce-attrs">
        ${ATTRIBUTES.map(a => `
          <label class="ce-attr" title="${a.name}">
            <span>${a.label}</span>
            <input class="input" type="number" min="1" max="30" data-attr="${a.key}" value="${c.attributes[a.key]}">
            <b data-mod="${a.key}">${formatMod(modifier(c.attributes[a.key]))}</b>
          </label>`).join('')}
      </div>
      <p class="text-muted ce-hint">O número de baixo é o modificador que entra nas rolagens: (valor − 10) dividido por 2, para baixo.</p>
    </section>

    <section class="ce-block">
      <h3 class="panel-title">Combate</h3>
      <div class="ce-fields">
        <label class="ce-cell ce-num"><span>CA</span>
          <input class="input" type="number" data-field="ac" value="${c.ac}" min="0" max="40"></label>
        <label class="ce-cell ce-num"><span>Vida máx.</span>
          <input class="input" type="number" data-field="hpMax" value="${c.hpMax}" min="1" max="999"></label>
        <label class="ce-cell ce-num"><span>Mana máx.</span>
          <input class="input" type="number" data-field="resources.manaMax" value="${c.resources.manaMax}" min="0" max="999"></label>
      </div>
    </section>

    ${listHtml(c, 'attacks')}
    ${listHtml(c, 'spells')}
    ${listHtml(c, 'items')}

    <section class="ce-block">
      <h3 class="panel-title">História e anotações</h3>
      <label class="ce-cell ce-wide"><span>História (aparece para o grupo)</span>
        <textarea class="input" rows="3" data-field="bio" maxlength="${LIMITS.longText}">${val(c.bio)}</textarea></label>
      <label class="ce-cell ce-wide"><span>Anotações</span>
        <textarea class="input" rows="4" data-field="notes" maxlength="${LIMITS.notes}">${val(c.notes)}</textarea></label>
    </section>`;
}

export function mountCharacterEditor(container, character, { onChange = () => {} } = {}) {
  let state = normalizeCharacter(character);

  const render = () => { container.innerHTML = formHtml(state); };
  // Valor já normalizado do campo, para mostrar no input depois de ajustar
  const readBack = ({ attr, list, index, key, field }) => {
    if (attr) return state.attributes[attr];
    if (list) return state[list][index]?.[key];
    if (field) { const [a, b] = field.split('.'); return b ? state[a][b] : state[a]; }
    return undefined;
  };
  const changed = () => onChange(state);

  container.classList.add('character-editor');

  container.addEventListener('input', (e) => {
    const el = e.target;
    const num = el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value;
    if (el.dataset.field) {
      const [a, b] = el.dataset.field.split('.');
      if (b) state[a] = { ...state[a], [b]: num };
      else state[a] = num;
      if (a === 'class' && !state.avatarUrl) container.querySelector('#cePhoto').src = portrait(state);
    } else if (el.dataset.attr) {
      state.attributes = { ...state.attributes, [el.dataset.attr]: num };
      const mod = container.querySelector(`[data-mod="${el.dataset.attr}"]`);
      if (mod) mod.textContent = formatMod(modifier(num));
    } else if (el.dataset.list) {
      const { list, index, key } = el.dataset;
      state[list] = state[list].map((row, i) => (i === Number(index) ? { ...row, [key]: num } : row));
    } else {
      return;
    }
    changed();
  });

  container.addEventListener('change', (e) => {
    // Ao sair do campo, ajusta aos limites (ex.: FOR 99 vira 30) e mostra o valor final
    if (e.target.matches('input[type=number], select')) {
      state = normalizeCharacter(state);
      if (e.target.hasAttribute('data-rerender')) {
        // "Como acerta" mostra ou esconde os campos do teste de resistência
        const { list, index, key } = e.target.dataset;
        render();
        container.querySelector(`[data-list="${list}"][data-index="${index}"][data-key="${key}"]`)?.focus();
        changed();
        return;
      }
      const v = readBack(e.target.dataset);
      if (v !== undefined && v !== null) e.target.value = v;
      changed();
    }
  });

  container.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    const del = e.target.closest('[data-remove]');
    if (add) {
      state[add.dataset.add] = [...state[add.dataset.add], LISTS[add.dataset.add].blank()];
      state = normalizeCharacter(state);
      render();
      container.querySelector(`[data-list="${add.dataset.add}"][data-index="${state[add.dataset.add].length - 1}"]`)?.focus();
      changed();
    } else if (del) {
      state[del.dataset.remove] = state[del.dataset.remove].filter((_, i) => i !== Number(del.dataset.index));
      render();
      changed();
    } else if (e.target.id === 'ceClearPhoto') {
      state.avatarUrl = '';
      render();
      changed();
    }
  });

  container.addEventListener('change', async (e) => {
    if (e.target.id !== 'ceFile') return;
    const file = e.target.files[0];
    const msg = container.querySelector('#cePhotoMsg');
    if (!file) return;
    msg.textContent = 'Enviando foto...';
    try {
      state.avatarUrl = await uploadImage(file, { maxSide: AVATAR_SIDE });
      render();
      changed();
    } catch (err) {
      msg.textContent = err.message;
    }
  });

  render();
  return {
    value: () => normalizeCharacter(state),
    set: (c) => { state = normalizeCharacter(c); render(); }
  };
}
