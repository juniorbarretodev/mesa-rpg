# 🐉 Lote 2: mapas, variações e personagens

**Situação:** os personagens estão **prontos** (14 folhas, 84 peças, seção 3) e os **mapas novos também**
(20 mapas, originais em [`mapas/`](mapas/)). Falta gerar só as **12 variações** (seção 2).

> Os prompts estão em inglês porque os geradores entendem melhor. O resto está em português.
> **Direitos:** veja a nota no fim de [`MAPAS_NOVOS.md`](MAPAS_NOVOS.md); vale o mesmo aqui.

## Lista para gerar (marque o que já fez)

**Mapas novos** (prontos)
- [x] 1. `covil-dragao.jpg`: Covil do Dragão (dragões anciões, kobolds; música: *Brasa do Dragão* (nova))
- [x] 2. `cripta-lich.jpg`: Cripta do Lich (lich, dracolich, mortos-vivos; música: *Coroa de Ossos* (nova)). Usar a versão ajustada `cripta-lich-ajustada.png`
- [x] 3. `mansao-vampiro.jpg`: Mansão do Vampiro (vampiros, espectro, caçador de vampiros; música: *Valsa da Meia-Noite* (nova))
- [x] 4. `rio-amazonico.jpg`: Rio Amazônico (Iara, boto, Naiá, curupira, caipora, mapinguari, boitatá; música: *Toada do Rio* (nova))
- [x] 5. `salao-baile.jpg`: Salão de Baile do Palácio (realeza, atriz, cortesã, cafajeste, súcubo disfarçada; música: *Minueto da Corte* (nova))
- [x] 6. `navio-pirata.jpg`: Navio Pirata (piratas, capitão pirata, sereia; música: a do porto)
- [x] 7. `vilarejo.jpg`: Vilarejo do interior (fazendeiro, cachorro caramelo, saci, mula sem cabeça; música: *Baião da Estrada* (nova)). Gerado de novo com o prompt reforçado
- [x] 8. `mercado.jpg`: Mercado da Cidade (mercador, alquimista, ferreira, bardo, gnomo; música: a da praça)
- [x] 9. `bosque-fadas.jpg`: Bosque das Fadas (fada, ente, elfos; música: *Sino das Fadas* (nova))
- [x] 10. `mina-anoes.jpg`: Mina dos Anões (anão, golias, ogro; música: *Martelo e Bigorna* (nova))

**Mapas para contar história** (prontos)
- [x] 11. `navio-interior.jpg`: Interior do navio (luta no porão, motim, conversa com o capitão; música: a do porto)
- [x] 12. `quarto-estalagem.jpg`: Quarto da estalagem (descanso, conversa a sós, emboscada à noite; música: a da taverna)
- [x] 13. `teatro.jpg`: Teatro (a atriz, intrigas da corte, um crime no meio da peça; música: *Minueto da Corte*)
- [x] 14. `biblioteca.jpg`: Biblioteca do mago (investigação, enigmas, a pista; música: a do templo)
- [x] 15. `sala-guerra.jpg`: Sala de guerra (o rei planejando, a missão sendo dada; música: a do castelo)
- [x] 16. `cadeia.jpg`: Cadeia da cidade (interrogatório, resgate, fuga; música: a da masmorra)
- [x] 17. `caravana.jpg`: Caravana na estrada (viagem, mercador, assalto de bandidos; música: a da floresta)

**Extras** (prontos, sem substituir nada)
- [x] `oficina-gnomos.jpg`: Oficina dos gnomos
- [x] `acampamento-novo.jpg`: Acampamento novo (fica junto com o acampamento atual)

**Variações** (o Gemini edita o mapa original)
- [ ] A: `taverna-briga.png`, `taverna-chamas.png`, `caverna-cristais.png`, `cemiterio-despertar.png`
- [ ] A: `templo-profanado.png`, `praca-festa-junina.png`, `floresta-inverno.png`, `porto-tempestade.png`
- [ ] B (opcional): `masmorra-alagada.png`, `acampamento-atacado.png`, `castelo-ruinas.png`, `floresta-outono.png`

> **Resolução:** os mapas 1 a 12 e os extras vieram em 2048×2048; os mapas 13 a 17, em 1024×1024 (o aumento de
> resolução do Flow falhou). Os dois servem: o site usa no máximo 640×640. Não precisa aumentar.

Também vem uma música de **batalha contra chefe** (dragões, lich), sem imagem.

---

## 1. Mapas novos (10)

Abra uma conversa nova no Gemini, mande primeiro um mapa atual (ex.: `public/img/maps/taverna.png`) com a frase
*"Use esta imagem só como referência de estilo (pixel art, vista de cima, iluminação). Não copie o cenário."*,
depois cole **um prompt inteiro por vez** e peça **formato quadrado (1:1)**.

Confira sempre: **vista de cima**, sem pessoas nem bichos, sem texto, sem linhas de grade.
Se vier em perspectiva, responda: *"Make it strictly top-down, like a tabletop battle map."*

### 1. Covil do Dragão → `covil-dragao.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A red dragon's lair inside a volcanic cavern: a huge hoard of gold coins, goblets and gems piled in the north half, cracked black basalt floor, rivers of glowing orange lava along the east and west edges with narrow rock bridges, charred bones and broken shields of fallen adventurers, scorch marks, embers and smoke wisps, a wide tunnel entrance on the south side. Leave a large open area in front of the hoard for a huge creature. No characters, no creatures, no text.
```

### 2. Cripta do Lich → `cripta-lich.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An ancient necropolis crypt: dark stone floor with a glowing purple arcane circle in the center, stone sarcophagi along the east and west walls (some lids pushed open), a raised dais on the north side with a throne made of bones and a small glowing gem on a pedestal, rows of skulls in wall niches, candles with ghostly green and purple flames, cobwebs in the corners, a heavy sealed iron door on the south wall. No characters, no creatures, no text.
```
> **Ajustado depois de gerar:** a estrela de seis pontas do centro virou um círculo arcano de anéis e losangos,
> e as teias foram tiradas. Se gerar de novo, troque *"cobwebs in the corners"* por *"dust in the corners"*
> e acrescente *"the arcane circle made of rings and runes, no stars"*.

### 3. Mansão do Vampiro → `mansao-vampiro.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). The grand hall of a gothic vampire manor at night: dark checkered marble floor, a long crimson carpet leading to a raised dais with two ornate high-backed chairs in the north, tall arched windows with moonlight beams falling across the floor, a long dining table with silver candelabras and red wine goblets, a grand piano in the east, three ornate coffins in an alcove to the west, dusty portraits and red velvet curtains along the walls, a heavy double door in the south. Accent color deep crimson. No characters, no creatures, no text.
```

### 4. Rio Amazônico → `rio-amazonico.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A bend of a wide dark Amazon river at dusk crossing the map diagonally, a white sandy riverbank on the south side, giant Amazon water lily pads floating near the shore, a wooden stilt house (palafita) on the east bank with a small dock and a dugout canoe, huge tangled rainforest trees with buttress roots and hanging vines along the north edge, a few river rocks in the water, fireflies and mist over the water. Accent colors lush deep green and warm sunset orange. No characters, no animals, no text.
```

### 5. Salão de Baile do Palácio → `salao-baile.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A luxurious royal palace ballroom during a grand night ball: a wide polished white and gold marble dance floor with an inlaid star pattern in the center, three huge crystal chandeliers seen from above casting warm light, banquet tables with fine food, fruit towers and wine along the west wall, a small stage with musical instruments (harp, cello) in the north, velvet sofas and potted plants in cozy corners, a balcony with a stone balustrade overlooking a moonlit garden on the east side, grand doors in the south. No characters, no text.
```

### 6. Navio Pirata → `navio-pirata.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). The deck of a large pirate galleon seen strictly from above, bow pointing north, filling most of the map, surrounded by dark blue ocean waves on both sides: weathered wooden planks, two thick masts with coiled ropes at their bases, cannons lined along both rails, a raised captain's quarterdeck with a ship's wheel at the stern in the south, barrels, crates and a treasure chest, an open cargo hatch with a ladder, a rowboat tied to the side. No characters, no creatures, no text.
```

### 7. Vilarejo do interior → `vilarejo.png`
A primeira versão saiu em perspectiva; este é o prompt reforçado, que deu certo.
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Strictly top-down orthographic battle map seen from directly above like a tabletop battle mat, NO perspective, NO isometric view, building roofs seen flat from above, short soft shadows only. Square 1:1, designed for a 20x20 grid (do not draw grid lines). A small Brazilian countryside village in warm golden late-afternoon light: a red-earth dirt road crossing the map, simple colonial houses with orange clay tile roofs and white, ochre and light blue walls, a small white chapel with a bell tower on the north side, a big mango tree giving shade, a stone well, a wooden fence around a little vegetable garden, a rustic general store with a wooden bench and table outside, banana trees at the edges. No characters, no animals, no text.
```

### 8. Mercado da Cidade → `mercado.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A busy medieval fantasy city market square in daylight: cobblestone streets, colorful striped market stall awnings selling fruit, fabric, fish and pottery, an alchemist shop with shelves of glowing potion bottles and a small cauldron, a blacksmith forge with an anvil and racks of swords on the north side, a stone fountain in the center, a narrow dark alley in the southeast corner with crates and a puddle, carts and barrels scattered around. No characters, no animals, no text.
```

### 9. Bosque das Fadas → `bosque-fadas.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An enchanted fairy glade deep in a forest at twilight: a ring of giant glowing mushrooms in teal and pink around a mossy clearing, a small crystal-clear pond with lily pads and a tiny arched stone bridge, an ancient hollow tree with a little round door, softly glowing flowers, floating light motes, a winding dirt path from the south. Accent colors teal, pink and soft lavender. No characters, no creatures, no text.
```

### 10. Mina dos Anões → `mina-anoes.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A dwarven mine and forge hall carved into the mountain: mine cart rails crossing the map with two carts full of ore, a great forge with an anvil and a glowing furnace on the north wall, thick carved stone pillars decorated with geometric patterns (no letters), wooden support beams, a deep chasm with a rope bridge on the east side, stacked pickaxes, crates and lanterns. No characters, no creatures, no text.
```

---

## 1b. Mapas para contar história (7)

Mapas para cenas fora do combate (conversa, investigação, viagem), que também servem para luta.
Nenhum precisa de música nova: todos usam as que já existem. Mesma referência e mesmo formato quadrado da seção 1.

### 11. Interior do navio → `navio-interior.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). The lower deck interior of a pirate galleon, bow pointing north, the curved wooden hull walls framing the map: a cargo hold in the north with stacked barrels, crates and sacks, hammocks hanging between wooden beams in the middle, a row of cannons with small square gunports along both walls, the captain's cabin in the south with a big desk covered in sea charts, a treasure chest, a bed and round stern windows, a narrow ladder going up to the deck in the center, swinging lanterns giving warm light. No characters, no creatures, no text.
```

### 12. Quarto da estalagem → `quarto-estalagem.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). The upper floor of a cozy medieval inn at night: a wooden hallway crossing the map with a staircase going down, two guest rooms on each side, one larger room with a double bed with red blankets, a fireplace, a bathtub behind a folding screen, a small table with wine and candles, the other rooms with simple single beds, wardrobes and travel chests, a window with moonlight, warm candlelight. No characters, no text.
```

### 13. Teatro → `teatro.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A grand fantasy theater during a play: a wooden stage in the north with heavy deep red velvet curtains, painted stage scenery and footlights, rows of audience seats facing the stage in the middle, two private noble boxes with golden balconies on the east and west sides, a backstage area behind the stage with costume racks, mirrors and a dressing table, an orchestra pit in front of the stage, entrance doors in the south. No characters, no text.
```

### 14. Biblioteca do mago → `biblioteca.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An ancient wizard's library: tall bookshelves forming aisles across the map, reading tables with open books, scrolls and candles, a large brass telescope and a celestial globe in the northeast, a glowing blue magic orb on a pedestal in the center, a spiral staircase in one corner, a desk with an inkwell and scattered papers (no readable text), stacks of books on the floor, soft magical blue light mixed with warm candlelight. No characters, no text.
```

### 15. Sala de guerra → `sala-guerra.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A royal war council room inside a castle: a huge rectangular table in the center covered by a large painted map of a kingdom with small army figurines and flags, high-backed chairs around it with a bigger royal chair at the north end, weapon racks and suits of armor along the walls, royal blue banners with gold trim, a fireplace on the west wall, tall windows on the east, guard posts by the doors in the south. No characters, no text.
```

### 16. Cadeia da cidade → `cadeia.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A city jail: a guard room in the south with a desk, a key ring on a hook, a weapon rack and a small table with cards and mugs, a corridor running north with iron-barred prison cells on both sides containing straw beds and buckets, an interrogation room in the northeast with a single table and two chairs under a hanging lamp, a heavy locked iron door, damp stone walls, torches on the walls. No characters, no text.
```

### 17. Caravana na estrada → `caravana.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A merchant caravan stopped on a dirt road through open hills: the road crossing the map from west to east, three covered wagons with canvas tops in a line, crates, barrels and sacks of goods unloaded beside them, a small cooking fire, a broken wagon wheel, rocky outcrops and bushes on the hillsides where bandits could hide, a wooden road sign (no text), a small stream with a stone bridge on the east side. No characters, no animals, no text.
```

> Na caravana, as carroças vieram sem cavalos: o mestre coloca a peça de cavalo e decide quantos animais tem na cena.

---

## 2. Variações dos mapas atuais (12)

Aqui o Gemini **edita** o mapa que já existe, para o chão e as paredes continuarem no mesmo lugar
(assim as peças posicionadas não ficam em cima de parede quando o mestre troca a versão).

1. Abra uma conversa nova e **envie o mapa original** (ex.: `public/img/maps/taverna.png`).
2. Cole o **bloco de edição** abaixo e, logo depois, a mudança da variação.
3. Se ele redesenhar o mapa inteiro, responda:
   *"Keep the original layout exactly; only add the changes on top of it."*

### Bloco de edição (cole antes de cada mudança)
```
Edit this battle map. Keep exactly the same top-down camera, square size, layout, walls, floor plan and the position of every structure and large object. Keep the same pixel art style and color palette. Only change the following:
```

### Prioridade A

**Taverna › depois da briga** → `taverna-briga.png` (envie `taverna.png`)
```
The tavern right after a bar brawl: tables and stools overturned, broken mugs and plates scattered on the floor, puddles of spilled ale, a broken window, a cracked bar counter, the fireplace still burning low. No characters, no text.
```

**Taverna › em chamas** → `taverna-chamas.png` (envie `taverna.png`)
```
The tavern is on fire: flames spreading along the north and west walls and over some tables, patches of thick smoke, glowing embers on the floor, a fallen burning ceiling beam, strong orange firelight everywhere. No characters, no text.
```

**Caverna › cristais brilhantes** → `caverna-cristais.png` (envie `caverna.png`)
```
The cave is now filled with giant glowing crystals: clusters of tall pale blue and white crystals growing from the floor and walls, crystal shards scattered on the ground, a soft cold blue light reflecting on the stone, the blue mushrooms still glowing. No creatures, no text.
```

**Cemitério › os mortos despertam** → `cemiterio-despertar.png` (envie `cemiterio.png`)
```
The dead are rising: several graves are broken open with dirt thrown around them, cracked and tilted tombstones, an eerie green glow coming out of the open graves and through the mausoleum gate, thicker low fog. No characters, no creatures, no text.
```

**Templo › profanado** → `templo-profanado.png` (envie `templo.png`)
```
The temple has been desecrated: the golden sun mosaic cracked and stained dark, the altar broken in half, black candles burning with purple flames, toppled and broken pews, torn banners, abstract dark necromantic symbols painted on the floor (no letters). No characters, no text.
```

**Praça › festa junina** → `praca-festa-junina.png` (envie `praca.png`)
```
The village square decorated for a Brazilian "festa junina" night festival: strings of small colorful paper bunting flags crossing the whole square, a big bonfire near the well, food stalls with corn, popcorn and sweets, hanging paper lanterns, hay bales to sit on, warm festive light against the night sky. No characters, no text.
```

**Estrada na floresta › inverno** → `floresta-inverno.png` (envie `floresta.png`)
```
Deep winter: the ground and the road covered in snow, the stream frozen with cracked ice, bare deciduous trees and snow-covered pines, footprints and cart tracks on the road, cold blue light. No characters, no text.
```

**Porto › tempestade** → `porto-tempestade.png` (envie `porto.png`)
```
A violent storm at night: dark choppy sea with white foam crashing against the piers, heavy diagonal rain, the moored ship tilted with a torn sail, crates knocked over, puddles on the quay, a bright flash of lightning light. No characters, no text.
```

### Prioridade B (opcional)

**Masmorra › alagada** → `masmorra-alagada.png` (envie `masmorra.png`)
```
The dungeon is partially flooded: dark water covering the lower half of the floor, the pit trap filled with water, floating debris and bones, torches lit only on the dry side. No characters, no text.
```

**Acampamento › depois da emboscada** → `acampamento-atacado.png` (envie `acampamento.png`)
```
The camp after a night ambush: one tent torn and collapsed, the cart overturned with supplies spilled, the campfire scattered into embers, arrows stuck in the ground and in the logs. No characters, no animals, no text.
```

**Salão do trono › em ruínas** → `castelo-ruinas.png` (envie `castelo.png`)
```
The throne hall in ruins after a siege: holes in the roof letting in beams of daylight, rubble and fallen pillars, torn and burned banners, the throne cracked, vines growing through the cracks in the floor. No characters, no text.
```

**Estrada na floresta › outono** → `floresta-outono.png` (envie `floresta.png`)
```
Autumn: foliage in orange, red and yellow, fallen leaves covering the road and the ground, the stream running low, soft golden light. No characters, no text.
```

---

## 3. Personagens (prontos)

Corpo inteiro no tabuleiro; o "cartão" (lista de peças, ficha, livro do mestre) é um zoom no rosto do mesmo desenho.
Cada folha tem 6 personagens. Os originais (como saíram do gerador) estão em [`folhas/`](folhas/).

| Folha (arquivo) | Personagens | Fundo |
|---|---|---|
| `folha-npcs-1` | dragão vermelho jovem, lich, cachorro caramelo, fada, gnomo, anão | magenta |
| `folha-npcs-2` | kobold, zumbi, gosma, ogro, bandido, mímico | magenta |
| `folha-herois` | guerreiro, maga, clérigo, ladino, patrulheiro, aventureiro | magenta |
| `folha-alta-classe` | atriz, espadachim de elite, elfa arquimaga, capitão pirata, santo, paladina | magenta |
| `folha-noite` | vampiro, vampira, lobisomem, lâmia, espectro, caçador de vampiros | magenta |
| `folha-elfos` | ente, cavalo, alto elfo, alta elfa, elfo negro, elfa negra | magenta |
| `folha-estrada` | garçonete, bruxa, vagabundo, chefe dos bandidos, monge, pirata | magenta |
| `folha-corte` | rei, rainha, princesa, aristocrata, mercador ganancioso, médica alquimista | magenta |
| `folha-povo` | fazendeiro, pescador, ferreira, bardo, taverneiro, curandeira | magenta |
| `folha-racas` | draconato, povo-lobo, tiefling, aasimar, golias, halfling | magenta |
| `folha-seducao` | súcubo, sereia, cortesã, cafajeste, boto, elfa sedutora | **verde** |
| `folha-folclore-1` | curupira, saci, caipora, Iara, Comadre Fulozinha, Naiá | magenta |
| `folha-folclore-2` | mapinguari, mula sem cabeça, boitatá, Cuca, corpo-seco, Matinta Pereira | magenta |
| `folha-dragoes` | dragões anciões vermelho, dourado, negro, azul e prateado, dracolich | magenta |

**Acertos na importação** (feitos no código, sem gerar de novo): auréolas do santo e do aasimar e o sopro do
dragão prateado ficam rosados ao tirar o magenta → repintar de dourado / azul-gelo; fio verde no contorno do boto.

**Gerar de novo, se quiser** (opcional): saci com uma perna só (*"only ONE leg, the other leg is completely missing"*);
pés do curupira virados para trás; atriz com máscara de teatro; santo sem cruzes; lâmia com top mais discreto.

### Grupos no livro do mestre

| Grupo | Personagens |
|---|---|
| Heróis e aventureiros | guerreiro, maga, clérigo, ladino, patrulheiro, aventureiro, caçador de vampiros |
| Raças de herói | draconato, povo-lobo, tiefling, aasimar, golias, halfling |
| Povos da fantasia | alto elfo, alta elfa, elfo negro, elfa negra, anão, gnomo, fada, sereia, elfa sedutora |
| Realeza e nobreza | rei, rainha, princesa, aristocrata, atriz, espadachim de elite |
| Fé e magia | santo, paladina, monge, elfa arquimaga, médica alquimista, bruxa |
| Cidade e campo | fazendeiro, pescador, ferreira, bardo, taverneiro, garçonete, curandeira, mercador ganancioso, vagabundo, cortesã, cafajeste (+ aldeão, guarda, mago ancião) |
| Fora da lei | bandido, chefe dos bandidos, pirata, capitão pirata |
| Animais | cachorro caramelo, cavalo (+ lobo) |
| Mortos-vivos | lich, zumbi, espectro, vampiro, vampira (+ esqueleto) |
| Monstros | lobisomem, lâmia, ente, ogro, kobold, gosma, mímico, súcubo (+ goblin, orc) |
| Folclore brasileiro | curupira, saci, caipora, Iara, Comadre Fulozinha, Naiá, boto, mapinguari, mula sem cabeça, boitatá, Cuca, corpo-seco, Matinta Pereira |
| Dragões | dragão vermelho jovem, vermelho, dourado, negro, azul, prateado, dracolich |

**Tamanho no tabuleiro** (regras do SRD 5.2.1): dragões anciões 4×4 casas; dragão jovem, ente, mapinguari,
boitatá e ogro maiores que 1 casa (a definir com as fichas).

---

## 4. Depois de gerar

- **Mapas e variações:** mande aqui na conversa (ou salve em `novos-mapas/` com o nome da lista).
  Os originais ficam guardados em [`mapas/`](mapas/). O importador corta, reduz para 640×640 e cadastra com nome, grupo e música.
- **Personagens:** o importador recorta cada folha, tira o fundo (magenta ou verde), faz os acertos acima,
  gera a peça do tabuleiro e o recorte do cartão. Antes de entrar no site, tudo aparece numa página para aprovação.
