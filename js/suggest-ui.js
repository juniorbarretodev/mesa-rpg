// Lista de sugestões presa a um campo de texto (padrão "combobox" do WAI-ARIA):
// setas escolhem, Enter ou Tab usam, Esc fecha. Serve ao chat e à bandeja de dados.
//
//   attachSuggest(input, { find(text) -> { matches, fragment }, render(item) -> html, onPick(item, fragment) })

let seq = 0;

export function attachSuggest(input, { find, render, onPick, above = false }) {
  if (!input) return null;
  const id = `sugestoes-${++seq}`;
  const host = input.parentElement;
  host.classList.add('suggest-host');

  const list = document.createElement('ul');
  list.id = id;
  list.className = `suggest-list${above ? ' above' : ''}`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Sugestões da sua ficha');
  list.hidden = true;
  host.appendChild(list);

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', id);
  input.setAttribute('aria-expanded', 'false');

  let items = [];
  let fragment = '';
  let active = -1;

  const close = () => {
    items = []; active = -1;
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };

  const paint = () => {
    list.innerHTML = items.map((item, i) => `
      <li id="${id}-${i}" role="option" class="suggest-item" aria-selected="${i === active}" data-i="${i}">${render(item)}</li>`).join('');
    if (active >= 0) input.setAttribute('aria-activedescendant', `${id}-${active}`);
    else input.removeAttribute('aria-activedescendant');
  };

  const update = () => {
    const r = find(input.value) || { matches: [] };
    items = r.matches || [];
    fragment = r.fragment || '';
    if (!items.length) return close();
    active = 0;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    paint();
  };

  const pick = (i) => {
    const item = items[i];
    const frag = fragment;
    close();
    if (item) onPick(item, frag);
  };

  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + items.length) % items.length;
      paint();
    } else if ((e.key === 'Enter' || e.key === 'Tab') && active >= 0) {
      e.preventDefault();
      pick(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });
  input.addEventListener('blur', () => setTimeout(close, 150));
  // mousedown para não perder o foco do campo antes do clique
  list.addEventListener('mousedown', (e) => {
    const li = e.target.closest('[data-i]');
    if (!li) return;
    e.preventDefault();
    pick(Number(li.dataset.i));
  });

  return { close, refresh: update };
}
