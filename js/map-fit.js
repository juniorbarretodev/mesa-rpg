// Mantém o mapa com tamanho lógico fixo (800×600) e o reduz com transform
// quando a tela é mais estreita. Assim as posições dos tokens, salvas em
// pixels, continuam batendo entre mestre e jogadores em qualquer tela.

export const MAP_WIDTH = 800;
export const MAP_HEIGHT = 600;

export function fitMapToWidth(box) {
  if (!box || box.parentElement?.classList.contains('map-fit')) return;

  const outer = document.createElement('div');
  outer.className = 'map-fit';
  box.parentNode.insertBefore(outer, box);
  outer.appendChild(box);

  Object.assign(box.style, {
    width: `${MAP_WIDTH}px`,
    height: `${MAP_HEIGHT}px`,
    maxWidth: 'none',
    margin: '0',
    transformOrigin: 'top left'
  });

  const apply = () => {
    const scale = Math.min(1, outer.clientWidth / MAP_WIDTH) || 1;
    box.style.transform = scale < 1 ? `scale(${scale})` : '';
    outer.style.height = `${MAP_HEIGHT * scale}px`;
  };

  if ('ResizeObserver' in window) new ResizeObserver(apply).observe(outer);
  else window.addEventListener('resize', apply);
  apply();
}
