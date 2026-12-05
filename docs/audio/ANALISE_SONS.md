# Análise de áudio — Mesa RPG

Levantamento feito lendo o código (`js/sounds.js`, `js/dice.js`, `js/battle.js`,
`js/master.js` e os HTML de cada tela) e cruzando com a arte já gerada
(`public/img/vfx`, `public/img/ui/status`, `public/img/maps`).

Legenda de prioridade: **P1** = essencial para a experiência, **P2** = deixa bem
mais vivo, **P3** = opcional / acabamento.

---

## 1. O que existe hoje

| Arquivo | Usado? | Onde |
| --- | --- | --- |
| `dice/roll.wav` | Sim | Toda rolagem (lobby, mestre, jogador, iniciativa) |
| `dice/land.wav` | Sim | Fim da rolagem, **e também** no ajuste de HP pelo mestre |
| `combat/magic_cast.wav` | Sim | Qualquer habilidade detectada pelo chat |
| `combat/death_enemy.wav` | Sim | Token inimigo derrotado |
| `combat/death_monster.wav` | Sim | Token NPC/objeto derrotado |
| `combat/death_hero.wav` | **Não** | Nenhum código chama a morte de herói |
| `combat/sword_hit.wav` | **Não** | Nenhum código toca |
| `ui/button_click.ogg` | Sim | Copiar código, abas, alguns botões |
| `ui/notification.mp3` | Sim | Login, perfil salvo, NPC criado, token no mapa, "seu turno" |
| `ui/battle_start.wav` | Sim | Iniciar sessão (lobby) e ativar batalha (mestre) |

São 10 arquivos em 3 formatos diferentes (wav/ogg/mp3), somando ~1,7 MB — os
`.wav` de combate passam de 300 KB cada.

---

## 2. Diagnóstico (problemas encontrados)

**D1. Todas as magias têm o mesmo som.** `SPELL_SOUNDS` aponta fogo, gelo, cura e
trovão para o mesmo `magic_cast.wav`. Além disso, as habilidades são criadas
pelo jogador e nunca recebem `soundType`, então mesmo com arquivos diferentes
cairia sempre no som padrão. *Solução proposta:* deduzir o elemento pelo nome
da habilidade ("bola de **fogo**", "raio **congelante**", "**cura**r ferimentos").

**D2. Rolagem de dados toca fora de ordem e em dobro.** `DiceSystem.rollWithAnimation`
já toca `land.wav` no fim, e logo depois as telas chamam `playDiceRoll()` +
`playDiceLand()` de novo. No painel do mestre o resultado é: animação muda →
"cair" → "rolar" → "cair". Crítico (20 natural) e falha crítica (1 natural)
usam o mesmo som de "cair".

**D3. O botão "Som: mudo" não silencia tudo.** Os sons do `DiceSystem` usam
`new Audio()` direto, sem passar pelo `SoundManager`, então ignoram o mudo.
O botão só existe no painel do jogador e não é lembrado ao recarregar a página.

**D4. Sons de interface chamados sem extensão.** `button_click` e `notification`
são chamados sem `.ogg`/`.mp3`; o código tenta `.wav` primeiro (erro 404 no
console), depois a próxima extensão. **Correção do que eu disse antes:** eles
*tocam*, mas com atraso na primeira vez e gerando erros.

**D5. Som repetido rápido não toca de novo.** O áudio fica em cache e, se ainda
estiver tocando, um novo `play()` não reinicia — cliques rápidos ficam mudos.

**D6. Eventos importantes sem som:** dano aplicado (o `sword_hit.wav` está
parado), cura, morte/queda de herói, fim de batalha (vitória), passagem de
turno/nova rodada para o mestre, aplicar status, erro (ex.: "sem mana").

**D7. Um som genérico para tudo.** `notification` serve para login, NPC criado,
token no mapa e "é a sua vez" — o aviso de turno, o mais importante, se perde.

**D8. Ajuste de HP com som de dado.** O mestre ao clicar −1/+1 no HP ouve o som
de dado caindo.

**D9. `preload()` vazio.** Nada é carregado antes; o primeiro som de cada tipo
atrasa.

---

## 3. Sons necessários

Origem sugerida: **Retrô** = gero por código (8/16-bit, combina com o pixel art,
sem direitos autorais); **Realista** = pacote CC0 (Kenney) ou ElevenLabs.

### 3.1 Interface (P1)

| ID | Quando toca | Hoje | Origem |
| --- | --- | --- | --- |
| `ui/clique` | Botões e abas | existe (ogg) | Retrô |
| `ui/confirmar` | Salvar perfil, criar sala, copiar código | — | Retrô |
| `ui/erro` | Login falhou, sem mana, ação inválida | — | Retrô |
| `ui/notificacao` | Mensagem do sistema, NPC criado | existe (mp3) | Retrô |
| `ui/abrir-modal` | Abrir janela de NPC/status | — | Retrô (P3) |
| `ui/entrou-sala` | Jogador entrou/saiu do lobby | — | Retrô (P2) |

### 3.2 Dados (P1)

| ID | Quando toca | Hoje | Origem |
| --- | --- | --- | --- |
| `dados/rolar` | Início da rolagem | existe | Realista |
| `dados/cair` | Resultado comum | existe | Realista |
| `dados/critico` | 20 natural | usa "cair" | Retrô (fanfarra curta) |
| `dados/falha` | 1 natural | usa "cair" | Retrô (som "triste") |

### 3.3 Batalha (P1)

| ID | Quando toca | Hoje | Origem |
| --- | --- | --- | --- |
| `batalha/inicio` | Ativar batalha | existe | Retrô |
| `batalha/vitoria` | Encerrar batalha | — | Retrô |
| `batalha/seu-turno` | Jogador da vez (só para ele) | usa notificação | Retrô |
| `batalha/proximo-turno` | Turno passa / nova rodada | — | Retrô (P2) |
| `batalha/iniciativa` | Fase de iniciativa começa | — | Retrô (P2) |
| `combate/corte` | Ataque corpo a corpo (VFX `corte`) | existe, sem uso | Realista |
| `combate/flecha` | Ataque à distância (VFX `flecha`) | — | Realista (P2) |
| `combate/impacto` | Dano aplicado pelo mestre (VFX `impacto`) | — | Realista |
| `combate/hp-baixo` | HP do jogador ≤ 25% | — | Retrô (P2) |
| `morte/heroi` | HP do jogador chega a 0 | existe, sem uso | Retrô |
| `morte/inimigo` | Inimigo derrotado | existe | Retrô |
| `morte/monstro` | NPC/monstro derrotado | existe | Retrô |

### 3.4 Magias — uma por VFX já desenhado (P1/P2)

| ID | Palavras que disparam | VFX correspondente | Origem |
| --- | --- | --- | --- |
| `magia/fogo` | fogo, chama, incendiar | `fogo`, `explosao` | Retrô |
| `magia/gelo` | gelo, congelar, frio | `gelo` | Retrô |
| `magia/trovao` | raio, trovão, relâmpago | `trovao` | Retrô |
| `magia/cura` | cura, curar, regenerar | `cura` | Retrô |
| `magia/bencao` | bênção, abençoar, proteção | `aura-bencao` | Retrô (P2) |
| `magia/veneno` | veneno, ácido, toxina | `aura-veneno` | Retrô (P2) |
| `magia/arcana` | qualquer outra | — | Retrô |

### 3.5 Status — reaproveitam magias quando possível (P3)

| Status (ícone) | Som |
| --- | --- |
| envenenado, queimando, congelado, abençoado | reusa a magia do mesmo elemento |
| sangrando | `combate/corte` mais grave |
| atordoado | `status/atordoado` (piado "tonto", retrô) |
| escudo | `status/escudo` (metal, realista) |
| invisível | `status/invisivel` (brilho sumindo, retrô) |

### 3.6 Mapa (P2)

| ID | Quando toca | Origem |
| --- | --- | --- |
| `mapa/token-colocar` | Token arrastado para o mapa | Realista (peça na mesa) |
| `mapa/token-remover` | Token removido | Retrô |
| `mapa/carregar` | Mapa trocado | Retrô (P3) |

### 3.7 Ambiente e música (P3 — fase separada, opcional)

Um loop por mapa pronto: taverna, masmorra, floresta, caverna, praça — mais um
tema de batalha. Exige controle de volume próprio e botão para desligar;
aqui o caminho seria Suno/Udio ou um pacote livre, não síntese por código.

---

## 4. Ajustes de código que acompanham o pacote

1. Centralizar **todos** os sons no `SoundManager` (inclusive os do `DiceSystem`).
2. Mapa de IDs → arquivos com extensão real; um formato só (`.mp3`, que todo
   navegador toca) e arquivos curtos e leves.
3. Reiniciar o som ao repetir (`currentTime = 0`) e `preload()` de verdade.
4. Botão de som em todas as telas, lembrado no `localStorage`, com volume.
5. Deduzir o elemento da magia pelo nome da habilidade.
6. Ligar os eventos que hoje são mudos (D6).

## 5. Para você decidir

- Música/ambiente (3.7) entra agora ou fica para depois?
- Mistura retrô + realista, ou tudo retrô para ficar 100% coerente com o pixel art?
- Algum momento do jogo que senti falta e não listei?

---

## 6. O que foi feito (dez/2026)

Decisões: **tudo retrô**, **música fica para depois** (3.7 em aberto).

- Pacote de 41 sons gerado por `tools/audio/gerar_sons.py` em `public/sounds/retro/`
  (mp3 mono, volume igualado por RMS, 448 KB). Os 10 arquivos antigos foram removidos.
- `js/sounds.js` reescrito: sons por ID, pré-carregamento, cópia do áudio a cada
  toque (repetição rápida funciona — D5), mudo e volume salvos no navegador e
  botão "Som" no mestre, no lobby e no jogador (D3, D9).
- Dados: "rolar" no início e o resultado no fim, sem duplicar; crítico e falha
  com som próprio no d20 (D2). O `DiceSystem` passou a usar o `SoundManager`.
- Magias e ataques: som escolhido pelo nome da habilidade (D1).
- Batalha: início, vitória, seu turno, próximo turno, nova rodada e iniciativa
  tocam a partir do estado da batalha, em todas as telas (D6, D7). Corrigido de
  quebra: a rodada nunca avançava no `nextTurn`.
- HP: dano, cura, HP baixo e queda do herói, para o mestre e para o próprio
  jogador; NPCs também (D6, D8). Status aplicados tocam o som do elemento.
- Mapa, janelas, login, perfil e lobby (entrada/saída de jogadores) com sons próprios.
