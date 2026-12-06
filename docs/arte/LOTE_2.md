# 🐉 Lote 2: mapas novos, variações e NPCs

Tudo que falta desenhar para o lote 2: **6 mapas novos** (cada um com música própria),
**variações dos mapas que já existem** e **12 retratos de NPC** em duas folhas.
As músicas e as fichas de combate dos NPCs ficam por conta do código.

> Os prompts estão em inglês porque os geradores entendem melhor. O resto está em português.
> **Direitos:** veja a nota no fim de [`MAPAS_NOVOS.md`](MAPAS_NOVOS.md); vale o mesmo aqui.

## Resumo do que gerar

### Mapas novos → pasta `novos-mapas/`

| Arquivo | Mapa | NPC da casa | Música (composta no código) |
|---|---|---|---|
| `covil-dragao.png` | Covil do Dragão | Dragão | *Brasa do Dragão*: épica e ameaçadora |
| `cripta-lich.png` | Cripta do Lich | Lich | *Coroa de Ossos*: órgão sombrio |
| `bosque-fadas.png` | Bosque das Fadas | Fada | *Sino das Fadas*: caixinha de música |
| `mina-anoes.png` | Mina dos Anões | Anão | *Martelo e Bigorna*: ritmo de martelos |
| `oficina-gnomos.png` | Oficina dos Gnomos | Gnomo | *Engrenagens*: saltitante |
| `vilarejo.png` | Vilarejo do interior | Cachorro caramelo | *Baião da Estrada*: baião em 8-bit |

Também vem uma música nova de **batalha contra chefe** (dragão, lich), sem imagem.

### Variações dos mapas atuais → pasta `novos-mapas/`

No livro do mestre elas aparecem juntas do mapa original (ex.: *Taverna › depois da briga*).
**Prioridade A** primeiro; a **B** é opcional.

| Arquivo | Variação | Prioridade | Música |
|---|---|---|---|
| `taverna-briga.png` | Taverna › depois da briga | A | a da taverna |
| `taverna-chamas.png` | Taverna › em chamas | A | a da taverna |
| `caverna-teias.png` | Caverna › covil das aranhas | A | a da caverna |
| `cemiterio-despertar.png` | Cemitério › os mortos despertam | A | a do cemitério |
| `templo-profanado.png` | Templo › profanado | A | *Coroa de Ossos* (a da cripta) |
| `praca-festa-junina.png` | Praça › festa junina | A | *Baião da Estrada* |
| `floresta-inverno.png` | Estrada na floresta › inverno | A | a da floresta |
| `porto-tempestade.png` | Porto › tempestade | A | a do porto |
| `masmorra-alagada.png` | Masmorra › alagada | B | a da masmorra |
| `acampamento-atacado.png` | Acampamento › depois da emboscada | B | a do acampamento |
| `castelo-ruinas.png` | Salão do trono › em ruínas | B | a do castelo |
| `floresta-outono.png` | Estrada na floresta › outono | B | a da floresta |

### Retratos de NPC → pasta `novas-pecas/`

| Arquivo | Retratos (na ordem da folha) |
|---|---|
| `folha-npcs-1.png` | Dragão · Lich · Cachorro caramelo · Fada · Gnomo · Anão |
| `folha-npcs-2.png` | Kobold · Zumbi · Aranha gigante · Ogro · Bandido · Mímico |

As pastas `novos-mapas/` e `novas-pecas/` ficam na raiz do projeto e não vão para o GitHub.
Se preferir, **me mande as imagens aqui na conversa** que eu importo.

---

## 1. Mapas novos

Mesmo passo a passo de [`MAPAS_NOVOS.md`](MAPAS_NOVOS.md): abra uma conversa nova no Gemini,
mande primeiro um mapa atual (ex.: `public/img/maps/taverna.png`) com a frase
*"Use esta imagem só como referência de estilo (pixel art, vista de cima, iluminação). Não copie o cenário."*,
depois cole um prompt por vez e peça **formato quadrado (1:1)**.

Confira sempre: **vista de cima**, sem pessoas nem bichos, sem texto, sem linhas de grade.
Se vier em perspectiva, responda: *"Make it strictly top-down, like a tabletop battle map."*

### Covil do Dragão → `covil-dragao.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A red dragon's lair inside a volcanic cavern: a huge hoard of gold coins, goblets and gems piled in the north half, cracked black basalt floor, rivers of glowing orange lava along the east and west edges with narrow rock bridges, charred bones and broken shields of fallen adventurers, scorch marks, embers and smoke wisps, a wide tunnel entrance on the south side. Leave a large open area in front of the hoard for a huge creature. No characters, no creatures, no text.
```

### Cripta do Lich → `cripta-lich.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An ancient necropolis crypt: dark stone floor with a glowing purple arcane circle in the center, stone sarcophagi along the east and west walls (some lids pushed open), a raised dais on the north side with a throne made of bones and a small glowing gem on a pedestal, rows of skulls in wall niches, candles with ghostly green and purple flames, cobwebs in the corners, a heavy sealed iron door on the south wall. No characters, no creatures, no text.
```

### Bosque das Fadas → `bosque-fadas.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). An enchanted fairy glade deep in a forest at twilight: a ring of giant glowing mushrooms in teal and pink around a mossy clearing, a small crystal-clear pond with lily pads and a tiny arched stone bridge, an ancient hollow tree with a little round door, softly glowing flowers, floating light motes, a winding dirt path from the south. Accent colors teal, pink and soft lavender. No characters, no creatures, no text.
```

### Mina dos Anões → `mina-anoes.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A dwarven mine and forge hall carved into the mountain: mine cart rails crossing the map with two carts full of ore, a great forge with an anvil and a glowing furnace on the north wall, thick carved stone pillars decorated with geometric patterns (no letters), wooden support beams, a deep chasm with a rope bridge on the east side, stacked pickaxes, crates and lanterns. No characters, no creatures, no text.
```

### Oficina dos Gnomos → `oficina-gnomos.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A cluttered gnome tinkerer's workshop: wooden plank floor, workbenches covered in gears, springs and tiny inventions, a big brass clockwork machine with copper pipes releasing steam in the northeast corner, shelves with colorful bottles and rolled blueprints (no readable text), a small copper airship model hanging from the ceiling, a round little door on the south wall, warm lamp light. No characters, no creatures, no text.
```

### Vilarejo do interior → `vilarejo.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, dark fantasy tabletop RPG mood.

Top-down orthographic battle map, square 1:1, designed for a 20x20 grid (do not draw grid lines). A small Brazilian countryside village in warm golden late-afternoon light: a red-earth dirt road crossing the map, simple colonial houses with clay roof tiles and painted walls in white, ochre and light blue, a small white chapel with a bell tower on the north side, a big mango tree giving shade, a stone well, a wooden fence around a little vegetable garden, a rustic general store with a wooden bench and table outside, banana trees at the edges. No characters, no animals, no text.
```

---

## 2. Variações dos mapas atuais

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

**Caverna › covil das aranhas** → `caverna-teias.png` (envie `caverna.png`)
```
The cave has become a giant spider lair: thick white webs stretched between stalagmites and across the corners, wrapped cocoons hanging from the webs, clusters of spider egg sacs, scattered bones, the blue mushrooms glowing dimmer. No creatures, no text.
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

## 3. Retratos de NPC (duas folhas)

Cada folha tem **6 retratos de busto em grade 3×2**, no mesmo estilo dos atuais
(`public/img/tokens/`). Mande primeiro um retrato atual como referência de estilo
(ex.: `public/img/tokens/enemies/orc.png`), com a mesma frase de referência dos mapas.

Confira: **fundo magenta liso** (vira transparente na importação), cada retrato no seu quadrado,
sem moldura, sem texto e com espaço entre eles.

### Folha 1 → `folha-npcs-1.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), with accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, rich but readable shading, dark fantasy tabletop RPG mood.

Character portrait sheet: six bust portraits in a 3x2 grid, each centered in its own equal square cell with generous empty space between cells, the head and shoulders filling about 80% of the cell, consistent lighting from the top-left, each facing slightly right:
1) young Red Dragon head with curved horns, glowing orange eyes and smoke curling from the nostrils,
2) Lich: skeletal sorcerer in a tattered dark purple robe, a tarnished gold crown, tiny glowing blue eyes, faint green aura,
3) friendly Brazilian "caramelo" street dog: mixed-breed mutt with short caramel-orange fur, half-floppy ears, white chest patch, happy open mouth, small red collar,
4) Fairy: tiny woman with pointed ears, iridescent dragonfly wings, a flower crown and glowing sparkles,
5) Gnome tinkerer: small old man with a big nose, bushy white beard, brass goggles on the forehead and a red pointy cap,
6) Dwarf warrior: braided red beard, horned iron helmet, stern look, an axe handle resting on the shoulder.
Solid flat magenta #FF00FF background everywhere, no frames, no text, no drop shadows.
```

### Folha 2 → `folha-npcs-2.png`
```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur, limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a) and parchment (#e8d8b0), with accent colors only where needed. Clean 1-pixel dark outlines, selective dithering, soft rim light, rich but readable shading, dark fantasy tabletop RPG mood.

Character portrait sheet: six bust portraits in a 3x2 grid, each centered in its own equal square cell with generous empty space between cells, the head and shoulders filling about 80% of the cell, consistent lighting from the top-left, each facing slightly right, menacing but readable:
1) Kobold: small reptilian humanoid with rusty-red scales, a crude spear and a sly grin,
2) Zombie: rotting grey-green skin, torn peasant clothes, blank white eyes,
3) Giant Spider: front view of the head, cluster of glowing red eyes, hairy body and dripping fangs,
4) Ogre: huge brutish face with small tusks, a crude bone necklace and a heavy brow,
5) Bandit: hooded rogue with a red bandana covering the lower face, scar over one eye, a dagger,
6) Mimic: a wooden treasure chest with iron bands whose lid opens into a mouth full of sharp teeth and a long purple tongue.
Solid flat magenta #FF00FF background everywhere, no frames, no text, no drop shadows.
```

---

## 4. Depois de gerar

- **Mapas e variações:** salve em `novos-mapas/` com o nome da tabela e rode
  `python tools/maps/importar_mapas.py`. O script corta, reduz para 640×640 e cadastra
  com nome, grupo e música.
- **Retratos:** salve em `novas-pecas/` e rode `python tools/tokens/importar_pecas.py`.
  O script corta a folha 3×2, tira o magenta e salva cada retrato em 64×64
  (128×128 para as criaturas grandes, como dragão e ogro, que ocupam mais casas no tabuleiro).

> Os dois scripts ganham os nomes deste lote junto com o código do lote 2.
> Gerou antes disso? Guarde as imagens nas pastas ou me mande por aqui.
