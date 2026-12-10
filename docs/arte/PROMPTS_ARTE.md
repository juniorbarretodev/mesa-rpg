# 🎨 Guia de Arte — Mesa RPG (pixel art moderna)

Catálogo dos assets visuais que o site usa (ou deveria usar) e prompts prontos para gerar cada um em uma IA de imagem.

> Os prompts estão em **inglês** porque a maioria dos geradores de imagem entende melhor assim. As explicações estão em português.

---

## 1. Antes de gerar: identidade visual

Hoje o site usa duas paletas que não conversam: azul-marinho (`#1a1a2e`, nas páginas) e marrom-escuro (`#1a1208`, nos cards do mestre). Recomendo unificar em **"noite + ouro velho + pergaminho"**:

| Papel | Cor | Uso |
|---|---|---|
| Fundo profundo | `#141226` | fundos, sombras |
| Fundo médio | `#1f1d3a` | painéis |
| Azul noturno | `#2b3a67` | destaques frios |
| Ouro velho | `#c9a84c` | molduras, títulos |
| Ouro claro | `#f4d78a` | brilho, hover |
| Pergaminho | `#e8d8b0` | texto e papel |
| Vermelho sangue | `#b3263b` | dano, inimigos |
| Verde musgo | `#3f8f4f` | cura, aliados |
| Roxo arcano | `#7c4dcc` | magia, iniciativa |
| Ciano gelo | `#5ec8e5` | gelo, mana |

Fontes atuais: **Cinzel** (títulos) e **IM Fell English** (texto). Elas combinam com o estilo e podem ficar.

### Bloco de estilo (cole no início de TODOS os prompts)

Esse bloco garante que todos os assets pareçam do mesmo jogo:

```
Modern refined pixel art, crisp hard-edged pixels, no anti-aliasing, no blur,
limited palette of deep night blues (#141226, #1f1d3a, #2b3a67), aged gold (#c9a84c, #f4d78a)
and parchment (#e8d8b0), with accent colors only where needed.
Clean 1-pixel dark outlines, selective dithering, soft rim light, rich but readable shading,
dark fantasy tabletop RPG mood.
```

Nos prompts abaixo, **`[STYLE]`** significa "cole o bloco acima aqui".

### Dicas técnicas (leia antes de gerar)

*Fonte: prática comum da comunidade de pixel art, não uma pesquisa formal. Trate como orientação.*

1. **IA quase nunca gera pixel art "de verdade".** Os pixels saem com tamanhos irregulares e bordas borradas. A solução é reduzir a imagem para a resolução-alvo (ex.: 64×64) usando **vizinho mais próximo (nearest neighbor)** e depois ajustar a paleta. Ferramentas: [Aseprite](https://www.aseprite.org/) (pago, padrão da área) ou [LibreSprite](https://libresprite.github.io/) (gratuito).
2. **Fundo transparente:** a maioria das IAs não gera transparência real. Peça um fundo de cor sólida chamativa (`solid flat magenta #FF00FF background`) e remova essa cor no editor.
3. **Animação:** IAs são ruins em sprite sheets com quadros consistentes. Gere o **quadro principal** e anime os outros no Aseprite, ou peça a sequência e corrija à mão.
4. **No site**, use `image-rendering: pixelated;` no CSS para as imagens não ficarem borradas quando ampliadas.
5. **Gere em lote por categoria** (todos os inimigos juntos, todos os ícones juntos). Fica mais consistente.

---

## 2. Prioridade sugerida

| # | Categoria | Por quê |
|---|---|---|
| 1 | Logo + tela de login | Primeira impressão do portfólio |
| 2 | Tokens de personagens e inimigos | Hoje são só uma letra num círculo |
| 3 | Ícones de dados e kit de UI | Aparecem o tempo todo |
| 4 | Mapas de batalha | O mestre precisa de mapas prontos para testar |
| 5 | Efeitos visuais (VFX) | Já existem placeholders no código (`js/placeholders/`) |
| 6 | Ilustrações de estado e banners | Acabamento |

---

## 3. Identidade: logo e telas

### 3.1 Logo
O site se chama "RPG Platform" e usa o emoji 🏰. Sugestão: adotar o nome **Mesa RPG**, que já é o nome do repositório.

```
[STYLE]
Game logo emblem for "MESA RPG", a virtual tabletop for role-playing games.
A golden twenty-sided die (d20) resting on an open ancient tome, small candle flame beside it,
ornate gold frame shaped like a heraldic shield, deep night blue background glow.
Leave empty space below the emblem for the title text. Centered, symmetrical, 256x256 pixel art,
solid flat magenta #FF00FF background.
```
> Gere o emblema **sem texto** e escreva "MESA RPG" com a fonte Cinzel por cima: texto gerado por IA quase sempre sai com erros.

### 3.2 Favicon
```
[STYLE]
Tiny 32x32 pixel art icon of a golden d20 die with a single highlight pixel,
dark outline, readable at very small size, solid flat magenta #FF00FF background.
```

### 3.3 Fundo da tela de login
```
[STYLE]
Wide landscape illustration, 480x270 pixel art (16:9), to be upscaled.
A cozy medieval tavern interior at night seen from a low angle: a large wooden round table
with a parchment map, scattered dice, miniature figures and candles, warm golden candlelight
contrasting with cold blue moonlight from a tall window. Leave the center-right area
darker and calm so a login form can sit on top. Atmospheric, no characters' faces visible.
```

### 3.4 Fundo do lobby (sala de espera)
```
[STYLE]
480x270 pixel art background. A stone castle gate at dusk with banners and torches,
adventurers' silhouettes waiting by a campfire in the foreground, starry night sky,
soft parallax-friendly composition with clear foreground, midground and background layers.
Calm, low-contrast so UI panels remain readable.
```

---

## 4. Tokens (peças do mapa)

Os tokens aparecem em círculos de ~50px. Gere em **64×64**, retrato de busto, olhando levemente para o lado.

### 4.1 Moldura de token (uma por tipo)
O código tem 4 tipos: `player`, `enemy`, `npc`, `object`.
```
[STYLE]
Set of four round token frames for a tabletop RPG, 64x64 each, arranged in a row:
1) heroic gold frame with small laurel details (player),
2) jagged dark red frame with tiny spikes (enemy),
3) simple silver-blue frame (neutral NPC),
4) plain bronze frame with rivets (object).
Empty transparent-looking center, solid flat magenta #FF00FF background.
```

### 4.2 Heróis (classes de personagem)
O padrão do código é "Aventureiro". Sugiro estas classes:
```
[STYLE]
Character portrait sheet, six bust portraits 64x64 each in a 3x2 grid, consistent lighting
from top-left, each facing slightly right:
1) Warrior with dented steel helmet and scar,
2) Mage with deep purple hood and glowing cyan eyes,
3) Rogue with dark green hood and half mask,
4) Cleric with white and gold vestments and holy symbol,
5) Ranger with leather cap and feather,
6) generic Adventurer with traveling cloak (default token).
Solid flat magenta #FF00FF background.
```

### 4.3 Inimigos (modelos que já existem em `js/master.js`)
```
[STYLE]
Enemy portrait sheet, four bust portraits 64x64 each in a row, menacing but readable:
1) Orc with tusks, war paint and iron pauldron, dark red accents,
2) Goblin with big ears, crooked grin and rusty dagger, green skin,
3) Skeleton with cracked skull and faint purple glow in eye sockets,
4) grey Wolf snarling, side view of head.
Solid flat magenta #FF00FF background.
```

### 4.4 NPCs (modelos que já existem)
```
[STYLE]
NPC portrait sheet, three bust portraits 64x64 each in a row, friendly or neutral expressions:
1) old Wizard with long white beard and blue pointed hat,
2) Villager with straw hat and brown tunic,
3) town Guard with blue tabard and kettle helmet.
Solid flat magenta #FF00FF background.
```

### 4.5 Objetos de cenário
```
[STYLE]
Top-down prop sprites for a battle map, each 64x64, arranged in a grid:
wooden treasure chest (closed and open), barrel, crate, campfire, wooden door,
stone pillar, bookshelf, table with chairs. Consistent top-down 3/4 view,
light from top-left, solid flat magenta #FF00FF background.
```

---

## 5. Kit de interface (UI)

### 5.1 Ícones de dados
O site tem botões para d4, d6, d8, d10, d12, d20, d100 e 2d6.
```
[STYLE]
Icon set of polyhedral RPG dice, 32x32 each, in a single row:
d4, d6, d8, d10, d12, d20, percentile d100 (two d10s), and a pair of d6.
Each die in polished gold with dark outline and one bright highlight, number of faces
clearly recognizable by silhouette. Solid flat magenta #FF00FF background.
```

### 5.2 Botões (com estados)
Os botões do site são: primário, secundário, perigo, sucesso e aviso.
```
[STYLE]
UI button sprite sheet for a fantasy game, each button 96x32, designed for 9-slice scaling
(plain stretchable center, decorated corners). Rows = variants:
1) primary: aged gold metal,
2) secondary: dark blue stone,
3) danger: deep red enamel,
4) success: mossy green enamel,
5) warning: amber.
Columns = states: normal, hover (brighter, glowing edge), pressed (shifted down 1px, darker),
disabled (desaturated grey). No text on buttons. Solid flat magenta #FF00FF background.
```

### 5.3 Painéis e molduras
```
[STYLE]
UI panel frame for 9-slice scaling, 96x96: dark night-blue parchment-like interior with
subtle texture, ornate aged gold border with corner rivets and tiny gem in each corner.
Plus a second variant: tooltip/chat bubble frame 48x48, simpler thin gold border.
Solid flat magenta #FF00FF background.
```

### 5.4 Barras de HP e mana
```
[STYLE]
Resource bar sprites, 128x16 each: empty bar frame in dark metal with gold caps,
red liquid fill for HP with a lighter top highlight, cyan-blue fill for mana,
and a small heart icon (16x16) and mana crystal icon (16x16) to sit at the left end.
Solid flat magenta #FF00FF background.
```

### 5.5 Ícones das abas da ficha
A ficha do jogador tem as abas Geral, Habilidades, Grimório e Itens.
```
[STYLE]
Four 32x32 UI icons in a row: 1) character silhouette badge (general info),
2) crossed sword and lightning (abilities), 3) closed spellbook with glowing rune (grimoire),
4) leather backpack (items). Gold and parchment tones, dark outline.
Solid flat magenta #FF00FF background.
```

### 5.6 Ícones de status
A ficha já guarda uma lista de status.
```
[STYLE]
Status effect icon set, 16x16 each, 8 icons in a row, extremely readable at small size:
poisoned (green skull drop), burning (orange flame), frozen (cyan snowflake),
stunned (yellow spinning stars), blessed (golden halo), bleeding (red drop),
shielded (blue shield), invisible (dashed outline eye).
Solid flat magenta #FF00FF background.
```

### 5.7 Indicadores de turno e mestre
```
[STYLE]
Small UI markers, 32x32 each: 1) golden crown (game master badge),
2) bouncing golden arrow pointing down (current turn indicator),
3) hourglass (waiting for roll), 4) crossed swords (battle mode).
Solid flat magenta #FF00FF background.
```

---

## 6. Mapas de batalha

Os mapas ficam atrás dos tokens. Peça **vista de cima, sem perspectiva**, e uma grade que combine com o tamanho dos tokens. Gere em 640×640 (grade de 20×20 casas de 32px) e amplie.

### 6.1 Taverna
```
[STYLE]
Top-down orthographic battle map, 640x640 pixel art, designed for a 20x20 grid of 32px tiles
(do not draw the grid lines). Interior of a medieval tavern: wooden plank floor,
bar counter along the north wall, round tables with stools, fireplace on the west wall,
barrels in a corner, entrance door on the south wall. Warm lighting, no characters.
```

### 6.2 Masmorra
```
[STYLE]
Top-down orthographic battle map, 640x640, 20x20 grid of 32px tiles (no grid lines drawn).
Dungeon chamber with cracked stone floor, narrow corridors leaving north and east,
collapsed pillar, a pit trap, torches on walls casting warm light pools, scattered bones.
No characters.
```

### 6.3 Estrada na floresta
```
[STYLE]
Top-down orthographic battle map, 640x640, 20x20 grid of 32px tiles (no grid lines drawn).
A dirt road crossing a dense forest diagonally, fallen log, small stream with stepping stones,
bushes for cover, an abandoned cart. Late afternoon light. No characters.
```

### 6.4 Caverna e praça da vila
Troque a descrição do cenário nos prompts acima:
- **Caverna:** `cave with uneven rock walls, glowing blue mushrooms, underground pool, stalagmites`
- **Praça da vila:** `cobblestone village square with a central well, market stalls, timber houses at the edges`

### 6.5 Mapas novos (com música)
Seis mapas novos (cemitério, porto, templo, salão do trono, pântano e acampamento), com prompts
prontos e um script que coloca a imagem no portal: veja [`MAPAS_NOVOS.md`](MAPAS_NOVOS.md).

Lote 2 (mais seis mapas, variações dos atuais e doze retratos de NPC): veja [`LOTE_2.md`](LOTE_2.md).

---

## 7. Texturas (tiles repetíveis)

Úteis para fundos de painel e para o mestre montar mapas.
```
[STYLE]
Seamless tileable texture, 32x32 pixel art, top-down view, must repeat without visible seams:
[escolha uma: old stone floor tiles | wooden planks | grass with small flowers |
packed dirt path | shallow water with ripples | dungeon brick wall |
aged parchment paper | dark leather with stitching].
```
> Depois de gerar, teste repetindo a imagem 3×3 no editor para ver se aparecem emendas.

---

## 8. Efeitos visuais (VFX)

O código já tem placeholders esperando esses efeitos em `js/placeholders/vfx.js` e `attack-anim.js`, e o som já diferencia magias de fogo, gelo, cura e trovão.

Peça cada efeito como **tira horizontal de quadros** (sprite sheet) de 64×64 por quadro.

### 8.1 Ataques físicos
```
[STYLE]
VFX sprite sheet, 6 frames of 64x64 in a single horizontal row, animation of a sword slash:
a bright white-gold arc appearing, sweeping, then fading into small sparks.
Pure effect only, no character. Solid flat black #000000 background (for additive blending).
```
Variações: `arrow projectile flying with motion trail` (flecha), `blunt impact with dust ring` (impacto).

### 8.2 Magias (uma por elemento)
```
[STYLE]
VFX sprite sheet, 8 frames of 64x64 in one horizontal row, spell impact animation:
[FIRE: a fireball bursting into orange and yellow flames with smoke wisps |
ICE: ice shards forming and shattering into cyan crystals and frost mist |
HEAL: soft green and gold motes spiraling upward with a gentle glow |
THUNDER: a lightning bolt striking down with a white flash and purple sparks].
Pure effect only, solid flat black #000000 background.
```
> Para efeitos de luz, fundo **preto** é melhor que magenta: no CSS dá para usar `mix-blend-mode: screen` e o preto some sozinho.

### 8.3 Explosão em área
```
[STYLE]
VFX sprite sheet, 8 frames of 128x128 in one row: circular explosion shockwave expanding
from the center, orange core, smoke ring, debris pixels flying outward, then dissipating.
Solid flat black #000000 background.
```

### 8.4 Morte de token
O código distingue morte de herói, inimigo e monstro.
```
[STYLE]
VFX sprite sheet, 6 frames of 64x64 in one row: [enemy: a puff of dark red smoke with a
fading skull silhouette | hero: golden light particles rising like a soul ascending |
monster: green-black ooze splash dissolving]. Solid flat black #000000 background.
```

### 8.5 Auras de status (em loop)
```
[STYLE]
Looping VFX sprite sheet, 4 frames of 64x64 in one row, aura around an empty token space:
[poison: green bubbles rising | burning: small flames flickering at the base |
frozen: frost crystals pulsing | blessed: golden halo rotating].
Seamless loop, solid flat black #000000 background.
```

### 8.6 Rolagem crítica de dados
```
[STYLE]
VFX sprite sheet, 8 frames of 96x96 in one row: [CRITICAL SUCCESS: golden starburst with
radiating light rays and sparkles | CRITICAL FAIL: cracked dark red shockwave with falling
shards]. Pure effect, solid flat black #000000 background.
```

---

## 9. Banners e ilustrações de estado

### 9.1 Início e fim de batalha
O som `battle_start.wav` já existe e o chat mostra "Batalha iniciada" e "Batalha encerrada".
```
[STYLE]
Horizontal ribbon banner, 320x64, [crossed swords in the center with red ribbon tails |
golden laurel wreath with a trophy in the center], empty space on both sides for text.
Solid flat magenta #FF00FF background.
```

### 9.2 Estados vazios
Hoje aparecem textos como "Nenhum jogador conectado" e "Nenhum token".
```
[STYLE]
Small empty-state illustration, 128x128: [an empty tavern chair with a hat resting on it
(no players yet) | a rolled-up map tied with string (no map loaded) |
a lonely d20 on a table (no rolls yet)]. Muted colors, calm, centered.
Solid flat magenta #FF00FF background.
```

---

## 10. Onde cada asset entra no código

| Asset | Arquivo |
|---|---|
| Logo, fundo de login | `index.html`, `css/layout.css` |
| Fundo do lobby | `lobby.html` |
| Tokens e molduras | `js/map.js` (render dos tokens), `player.html` |
| Modelos de NPC/inimigo | `js/master.js` → `npcTemplates` (dá para adicionar um campo `sprite`) |
| Dados | botões `.dice-btn` em `master.html` e `player.html` |
| Botões e painéis | `css/components.css` (`border-image` para 9-slice) |
| VFX | `js/placeholders/vfx.js` e `attack-anim.js` |
| Status | `player.html` (render de `sheet.status`) |

Sugestão de organização: salvar tudo em `public/img/` (`tokens/`, `ui/`, `vfx/`, `maps/`, `textures/`).
