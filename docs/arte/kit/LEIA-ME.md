# Mesa RPG · Kit de arte

Abra catalogo.html para visualizar o kit offline. Os caminhos em manifesto.json partem da raiz deste pacote. Cada entrada inclui largura e altura em pixels.

| Categoria | Aplicação prevista no guia |
| --- | --- |
| brand, backgrounds | index.html, lobby.html e css/layout.css |
| tokens | js/map.js, js/master.js (npcTemplates) e player.html |
| ui/dice | botões de dados em master.html e player.html |
| ui/buttons, ui/panels | css/components.css |
| ui/resources, ui/tabs, ui/status, ui/markers | ficha, turnos e indicadores |
| maps, textures | cenários de batalha e fundos repetíveis |
| vfx | js/placeholders/vfx.js e attack-anim.js |
| banners, states | início e fim de batalha, sala vazia, mapa e rolagens |

**Exibição.** Use image-rendering: pixelated e prefira ampliações inteiras. Cada mapa comporta 20 × 20 casas de 32 px. A grade pode ser desenhada pelo tabuleiro.

**Animações.** Cada PNG em vfx é uma tira horizontal. Leia frame, frames, fps e loop no manifesto. No canvas, recorte o quadro i em x = i × largura do quadro, y = 0. Use composição screen em CSS ou canvas para remover visualmente o preto. O catálogo repete as animações para inspeção; no jogo, repita continuamente apenas as quatro auras.

**Interface.** Os botões individuais têm 96 × 32 px. A folha agrupa nas colunas normal, hover, pressed e disabled e nas linhas primary, secondary, danger, success e warning. Os valores slice do manifesto seguem a ordem superior, direita, inferior e esquerda. Para os botões, use border-image-slice: 8 fill e bordas de 8 px. Aplique a mesma técnica aos painéis com os valores indicados. Para HP ou mana, sobreponha o PNG de preenchimento ao da barra e recorte o preenchimento proporcionalmente ao recurso restante.

**Tokens.** Recorte o retrato e o fundo com border-radius: 50%, sobreponha uma das quatro molduras de centro transparente e reduza o conjunto para o tamanho usado no mapa.

**Marca.** O emblema é fornecido com e sem o título. A versão com título usa Cinzel.
