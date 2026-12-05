// Mantém o mapa com tamanho lógico fixo (800×600) e o ajusta com transform
// ao espaço do centro da mesa (reduz em telas estreitas, amplia um pouco em
// telas largas, sem passar da altura da janela). Assim as posições das peças,
// salvas em pixels, continuam batendo entre mestre e jogadores em qualquer tela.

export const MAP_WIDTH = 800;
export const MAP_HEIGHT = 600;
const MAX_SCALE = 1.6;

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
    // Altura útil: a janela menos o cabeçalho e a faixa do grupo (~40%),
    // nunca abaixo de 320px para o mapa não sumir em telas baixas.
    const maxHeight = Math.max(320, window.innerHeight * 0.72);
    const scale = Math.min(MAX_SCALE, outer.clientWidth / MAP_WIDTH, maxHeight / MAP_HEIGHT) || 1;
    box.style.transform = scale !== 1 ? `scale(${scale})` : '';
    box.style.marginLeft = `${Math.max(0, (outer.clientWidth - MAP_WIDTH * scale) / 2)}px`;
    outer.style.height = `${MAP_HEIGHT * scale}px`;
  };

  if ('ResizeObserver' in window) new ResizeObserver(apply).observe(outer);
  window.addEventListener('resize', apply);
  apply();
}
