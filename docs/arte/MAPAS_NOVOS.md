# 🗺️ Mapas novos: prompts e importação

> **Lote 2** (covil do dragão, cripta do lich, bosque das fadas, mina dos anões, oficina dos gnomos,
> vilarejo do interior, variações dos mapas atuais e retratos de NPC): veja [`LOTE_2.md`](LOTE_2.md).

Seis mapas prontos novos, cada um com a sua música já composta (`js/music-tracks.js`).
Gere as imagens no Gemini (ou em outro gerador), salve com o nome indicado e rode um comando.

| Arquivo | Mapa | Música que toca junto |
|---|---|---|
| `cemiterio.png` | Cemitério ao luar | Velas ao Luar |
| `porto.png` | Porto e cais | Maré Alta |
| `templo.png` | Templo | Luz do Santuário |
| `castelo.png` | Salão do trono | Salão do Trono |
| `pantano.png` | Pântano | Brejo Escuro |
| `acampamento.png` | Acampamento | Brasas e Estrelas |

## Passo a passo

1. **Abra uma conversa nova no Gemini** e envie primeiro um dos mapas que já existem
   (`public/img/maps/taverna.png` ou `floresta.png`) com a frase:
   > Use esta imagem só como referência de estilo (pixel art, vista de cima, iluminação). Não copie o cenário.

   Assim os mapas novos ficam com a mesma cara dos atuais.
2. **Cole um prompt por vez** (os prompts estão abaixo, em inglês, porque os geradores entendem melhor).
   Peça formato **quadrado (1:1)**.
3. Confira o resultado: **vista de cima**, sem pessoas, sem texto, sem linhas de grade.
   Se vier em perspectiva, responda: *"Make it strictly top-down, like a tabletop battle map."*
4. **Baixe** a imagem e salve na pasta `novos-mapas/` (na raiz do projeto) com o nome da tabela.
   Pode ser `.png`, `.jpg` ou `.webp`. Essa pasta não vai para o GitHub.
5. Rode:
   ```bash
   python tools/maps/importar_mapas.py
   ```
   O script corta a imagem em quadrado, reduz para 640×640 (grade de 20×20 casas de 32 px),
   salva em `public/img/maps/` e adiciona o mapa ao livro do mestre, já com a música.
   Precisa do Pillow (`pip install pillow`).

Quer um mapa que não está na tabela? Salve com qualquer nome (ex.: `ruinas.png`): ele entra
na lista sem música própria, e o mestre escolhe uma no livro.

> **Direitos:** pelos termos do Google, o Google não reivindica a propriedade do que você gera,
> mas a responsabilidade pelo uso é sua, e a mesma imagem pode ser gerada para outra pessoa.
> Antes de cobrar pelo portal, confira os termos atuais do plano que você assina.

---

## Prompts

Todos começam com o mesmo bloco de estilo, para combinar com os mapas atuais.

### Cemitério ao luar → `cemiterio.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An old graveyard at night under cold moonlight: rows of crooked tombstones, a small stone mausoleum with an iron gate on the north side, a dead twisted tree, an open freshly dug grave, low fog patches, a gravel path from the south gate, a few candles and lanterns giving warm light pools. Open walkable areas between graves. No characters, no text.
```

### Porto e cais → `porto.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A wooden harbor dock at dusk: plank piers extending into dark blue sea water on the east half, a moored small sailing ship along one pier, stacked crates, barrels and coiled ropes, fishing nets, a crane with a hanging cargo net, cobblestone quay with a warehouse wall on the west edge, hanging lanterns. No characters, no text.
```

### Templo → `templo.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). Interior of an ancient temple: polished marble floor with a golden sun mosaic in the center, two rows of stone columns, a raised altar with candles and an offering bowl on the north side, wooden pews, braziers with soft flames, light beams from high windows, a large double door on the south wall. No characters, no text.
```

### Salão do trono → `castelo.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A royal castle throne hall: long red carpet from the south entrance to a golden throne on a raised dais at the north, stone floor, rows of pillars with hanging banners, suits of armor along the walls, a long banquet table on one side, chandeliers casting warm light, a balcony opening on the east wall. No characters, no text.
```

### Pântano → `pantano.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A murky swamp: patches of muddy ground and islands separated by dark green stagnant water, a rickety wooden boardwalk crossing the map, gnarled mangrove trees with hanging moss, reeds and lily pads, a half-sunken rowboat, a witch's hut on stilts in one corner, faint green glowing will-o'-the-wisps. No characters, no text.
```

### Acampamento → `acampamento.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An adventurers' camp in a forest clearing at night: a central campfire with logs to sit on, three canvas tents around it, bedrolls, a cooking pot on a tripod, tethered horses near a cart, a small stream on the east edge, surrounding pine trees as cover, warm firelight fading into cool blue darkness. No characters, no text.
```
