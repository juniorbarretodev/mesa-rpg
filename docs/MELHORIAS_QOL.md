# Melhorias de qualidade de vida — Mesa RPG

Levantamento de dez/2026, em duas frentes:

1. **Leitura do código** (`js/battle.js`, `js/master.js`, `js/map.js`, `js/sheet.js`,
   `js/chat.js`, `player.html`): o que existe, o que está quebrado e o que é lento.
2. **Pesquisa** sobre o que mestres e jogadores valorizam em mesas virtuais (VTTs).
   Cada fonte está marcada como **clara** (documentação ou anúncio oficial) ou
   **interpretativa** (opinião de fórum, review), como combinado.
   Observação: li os trechos que a busca retornou, não as páginas inteiras;
   nas linhas de fórum, o link aponta para a discussão onde a opinião apareceu.

Esforço estimado: **P** = algumas horas, **M** = um dia, **G** = vários dias.

---

## 1. O que a pesquisa diz

| Achado | Fonte | Tipo |
| --- | --- | --- |
| O essencial de uma VTT é o **mapa compartilhado com tokens**; dados, iniciativa e ficha são "extras" que dá para resolver por fora | Fórum EN World, ["What's the bare minimum for a VTT?"](https://www.enworld.org/threads/whats-the-bare-minimum-for-a-vtt.714916/) | Interpretativa (opiniões de vários mestres) |
| **Névoa de guerra** divide opiniões: uns querem como básico, outros vivem sem | Mesmo tópico do EN World | Interpretativa |
| **Rastreador de iniciativa automático** é das funções mais elogiadas: tira a conta e a ordenação das mãos do mestre | [EN World — Run an RPG Campaign Online](https://www.enworld.org/posts/9989967/) | Interpretativa (artigo de opinião) |
| **Condições com ícone no token**: a D&D Beyond lançou em jul/2026 o rastreamento das condições básicas sincronizado com a ficha, e em set/2026 os ícones no próprio token | [Anúncio D&D Beyond](https://www.dndbeyond.com/posts/2212-condition-tracking-comes-to-the-maps-vtt) e [changelog](https://www.dndbeyond.com/changelog) | **Clara** |
| Simplicidade é um diferencial: o Owlbear Rodeo é elogiado por ser leve, com névoa, cronômetro e **régua de medida** | [Review da PC Gamer](https://www.pcgamer.com/owlbear-rodeo-is-a-more-lightweight-virtual-tabletop-for-your-dandd-needs) | Interpretativa (review editorial) |
| Iniciativa e dados no Owlbear Rodeo são extensões oficiais com **visão compartilhada** entre mestre e jogadores | [Extensões oficiais do Owlbear Rodeo](https://extensions.owlbear.rodeo/initiative-tracker) | **Clara** |
| Fichas engessadas incomodam: a VTT deve "sair do caminho" e não impor regras | [Fórum da Paizo](https://paizo.com/threads/rzs2r6e9) | Interpretativa |
| No Roll20, automação de condições depende de scripts pagos ou da comunidade; marcadores esquecidos ligados são queixa comum | [Central de ajuda do Roll20](https://help.roll20.net/hc/en-us/articles/36126561603479-What-are-Automations) (clara) e fórum do Roll20 (interpretativa) | Mista |

**Leitura geral:** a Mesa RPG já cobre o núcleo (mapa, tokens, iniciativa, dados,
chat). O ganho maior agora não é inventar recursos grandes, e sim **fazer as
funções existentes funcionarem até o fim** e tirar atrito do combate.

---

## 2. Funções quebradas ou incompletas (corrigir primeiro)

| # | Problema | Onde | Impacto | Esforço |
| --- | --- | --- | --- | --- |
| F1 | **NPCs só existem na memória do mestre.** Recarregar a página apaga todos os cards de NPC (os tokens no mapa ficam, mas sem card para ajustar HP) | `js/master.js` (`npcCards`) | Alto | M |
| F2 | **Poção não cura.** Rola 1d4, mas não soma ao HP; e **apaga o item inteiro** mesmo com quantidade 2 | `player.html` (`useItem`), `js/sheet.js` (`removeItem`) | Alto | P |
| F3 | **Bônus de ataque ignorado.** A ficha mostra "1d6 +2", mas rola só 1d6 | `player.html` (`attachAbilityListeners`) | Alto | P |
| F4 | **Mana nunca é gasta.** O custo é só verificado; também não há barra de mana na tela | `js/battle.js` (`processBattleAction`) | Médio | P |
| F5 | **Token "invisível" aparece para os jogadores** com 30% de opacidade, entregando a posição | `js/map.js` (render do token) | Médio | P |
| F6 | **Esperas artificiais** de 3 s ao iniciar batalha, passar turno e encerrar, e de 5 s entre NPCs, "para evitar conflitos". Isso esconde uma condição de corrida em vez de resolvê-la | `js/battle.js`, `js/master.js` | Alto (combate parece travado) | M |
| F7 | **Dano aplicado pelo nome parcial:** "Orc" acerta o primeiro token cujo nome contém "Orc" (pode ser o "Orc Chefe") | `js/battle.js` (`masterConfirmDamage`) | Médio | P |
| F8 | **Arrastar token só funciona com mouse.** No celular e no tablet o jogador não consegue mover o próprio token | `js/map.js` (só `mousedown`) | Alto (o portal já é responsivo) | P |
| F9 | **Chat baixa o histórico inteiro a cada mensagem** e redesenha tudo. Em sessões longas fica lento | `js/chat.js` | Médio | P |
| F10 | **Nome com apóstrofo quebra o botão "Status"** do mestre (ex.: "D'Artagnan"), porque o nome vai dentro de um `onclick` | `js/master.js` | Baixo | P |
| F11 | **Jogador não consegue editar a ficha:** as funções de adicionar ataque, magia e item existem, mas nenhuma tela as usa | `js/sheet.js` | Alto | M |
| F12 | **Ficha sem atributos** (FOR, DES…). A iniciativa pede "DEX", que o jogador digita à mão | `js/sheet.js`, `player.html` | Médio | M |

---

## 3. Novas funções de qualidade de vida

### 3.1 Combate (maior ganho)

| Melhoria | Por quê | Evidência | Esforço |
| --- | --- | --- | --- |
| **Status com duração em rodadas**, que expira sozinho e aparece como ícone no token | Mestre esquece de tirar "Atordoado"; os ícones do kit já existem | D&D Beyond (clara); queixa no fórum do Roll20 (interpretativa) | M |
| **Barra de HP no token** (cheia para o mestre; para jogadores, só "ferido / muito ferido" nos inimigos) | Ver o estado da luta sem abrir cards | Padrão em VTTs (interpretativa) | P |
| **Dano/cura direto no token**: clicar, digitar o valor, aplicar | Hoje o dano passa pelo chat e confirmação | Sugestão minha (interpretativa) | M |
| **Vários alvos de uma vez** (bola de fogo em 3 goblins) | Área é comum em RPG | Sugestão minha | M |
| **Desfazer** o último dano, cura ou passagem de turno | Clique errado em combate é comum | Sugestão minha | M |
| **Mestre rola a iniciativa por quem demora** e atalho para passar o turno | Iniciativa trava se alguém está ausente | Elogio ao rastreador automático (interpretativa) | P |
| **Cronômetro de turno opcional** | Mantém o ritmo | Owlbear Rodeo (PC Gamer, interpretativa) | P |

### 3.2 Dados

| Melhoria | Por quê | Esforço |
| --- | --- | --- |
| **Notação completa**: `d20`, `1d20+1d4+3`, vantagem/desvantagem | Hoje só aceita `XdY+Z` | P |
| **Comando no chat**: `/r 2d6+3`, `/r d20 vant` | Mais rápido que procurar botão | P |
| **Rolagem secreta do mestre** (só ele vê) | Testes ocultos são básicos para o mestre | M |
| **Botões de vantagem/desvantagem** ao lado do d20 | Regra mais usada do D&D 5e | P |

### 3.3 Mapa

| Melhoria | Evidência | Esforço |
| --- | --- | --- |
| **Encaixe na grade** ao soltar o token | Padrão em VTTs (interpretativa) | P |
| **Régua de distância** (quadrados e metros) | Owlbear Rodeo (interpretativa) | M |
| **Ping**: clicar e segurar para chamar atenção num ponto | Sugestão minha | P |
| **Zoom e arrastar o mapa** | Mapas grandes no celular | M |
| **Névoa de guerra simples** (opcional) | EN World: divide opiniões (interpretativa) | G |

### 3.4 Mestre e sessão

| Melhoria | Esforço |
| --- | --- |
| **Bestiário**: salvar NPCs como modelos e reutilizar entre sessões (resolve junto o F1) | M |
| **Notas privadas do mestre** por sessão | P |
| **Descanso curto/longo**: um botão restaura HP e mana do grupo | P |

---

## 4. Ordem sugerida

1. **Fase 1 — fazer o que existe funcionar** (≈2–3 dias): F1 a F10. Em
   especial F6 (esperas), F2/F3 (poção e bônus) e F8 (toque no celular).
2. **Fase 2 — combate fluido**: status com duração e ícone no token, HP no token,
   dano direto no token, desfazer, iniciativa pelo mestre.
3. **Fase 3 — dados**: notação completa, `/r` no chat, vantagem, rolagem secreta.
4. **Fase 4 — ficha**: editor de ataques/magias/itens (F11) e atributos (F12).
5. **Fase 5 — mapa**: grade com encaixe, régua, ping, zoom; névoa por último.

Depois disso vem a avaliação da interface (se é intuitiva), já com as funções no lugar.

---

## 5. Andamento

**Etapa 1 — vida numa fonte só (feita):**
- A vida do jogador vive na ficha; a do NPC, no card salvo na sala
  (`rooms/{sala}/npcs`). A peça no mapa é só espelho (`js/vitals.js`).
  Dano na peça, no card ou na ficha chega aos três lugares.
- **F1** NPCs salvos: recarregar a página não apaga mais os cards. Removido o
  bloqueio de 5 s ao criar NPC.
- **F2** Poção cura de verdade e gasta 1 unidade; o item só some ao zerar.
- **F4** Mana é descontada ao usar magia.
- **F5** Peça invisível não aparece mais para os jogadores.
- **F7** Dano procura o nome exato antes de aceitar nome parcial.
- Jogador que chega a 0 de vida cai inconsciente (a peça fica no mapa).
- Regras do Firebase: o mestre pode alterar só vida, condições e recursos das
  fichas; só o mestre grava os NPCs. **É preciso publicar as regras novas.**

**Etapa 2 — nova disposição da mesa (feita):**
- Mestre e jogador usam o mesmo esqueleto (`css/table.css`): grupo em cima,
  ficha ou livro do mestre à esquerda, tabuleiro no centro, dados e conversa
  à direita, "em cena" embaixo do tabuleiro.
- Na batalha, a ordem de turno do mestre aparece na faixa do grupo.
- O jogador vê os inimigos e NPCs em cena sem números: "ferido", "quase caindo".
- O tabuleiro ocupa o centro e cresce em telas largas, sem passar da altura da janela.
- Tablet: as laterais descem para baixo do tabuleiro. Celular: grupo, tabuleiro,
  em cena, ficha e dados, nessa ordem, sem rolagem lateral.
- **F8** Arrastar peça com o dedo (Pointer Events). A peça cai onde foi solta.
- **F10** Nome com apóstrofo não quebra mais o botão de condições.
- Corrigido: remover a última peça não a tirava da tela.

**Personagens salvos + ficha completa (feita, pedido do usuário + F3, F11, F12):**
- Página `personagens.html`: criar, editar, duplicar, excluir, **baixar arquivo**
  e **importar arquivo** (`.mesa-rpg.json`). Salvo em `users/{uid}/characters`.
- Por que no servidor e não só no aparelho: cada personagem tem poucos KB (a
  foto fica no ImgBB, só o endereço é salvo), muito abaixo da cota gratuita do
  Firestore (1 GiB, 50 mil leituras e 20 mil escritas por dia na edição Standard,
  [documentação oficial](https://firebase.google.com/docs/firestore/quotas), **clara**).
  Guardar só no navegador é arriscado: o Safari apaga o armazenamento de sites
  após 7 dias sem uso ([relato da imprensa](https://www.theregister.com/2020/03/26/apple_relax_were_not_totally/)
  e [bug do WebKit](https://bugs.webkit.org/show_bug.cgi?id=211775), **interpretativa**:
  há relatos de comportamento inconsistente). O arquivo baixado cobre o backup.
- Lobby: o jogador escolhe o personagem que leva para a mesa.
- Ficha na mesa: atributos (toque = teste com d20), CA, barra de mana, ações de um
  toque com bônus aplicado (**F3**), edição da ficha na própria mesa (**F11**),
  iniciativa pela Destreza (**F12**). "Guardar no meu personagem" leva o progresso de volta.
- Mestre: botão "Ficha" em cada jogador para conferir e aprovar; marcação "conferir"
  enquanto não aprovada; mudanças na construção do personagem vão para o chat.
- Regras: só o dono lê os próprios personagens; o jogador não pode se aprovar nem
  ficar com vida acima da máxima; o mestre pode aprovar.
- Testes: `npm test` (10 testes do modelo, sem dependências).

**Etapa 3 — bandeja de dados (feita):**
- Bandeja única para mestre e jogador (`js/dice-tray.js`): visor grande, d4 a d100,
  notação livre (`1d20+1d4+3`, `2d6-1`) e campo "para quê?".
- **Vantagem/desvantagem** (regra do D&D 5e: rola dois d20 e fica com o maior ou o
  menor). Vale para a próxima rolagem de d20 e volta sozinha ao normal; também
  vale para ataques e magias da ficha.
- 20 natural = crítico, 1 natural = falha, mesmo com bônus; o visor e o registro destacam.
- **Registro público** da mesa: quem rolou, para quê, cada dado (o descartado
  aparece riscado) e o total. Filtro "Só minhas" (lembrado no aparelho).
- **Rolagem secreta do mestre**: os jogadores veem só "rolou em segredo"; o
  resultado fica em `masterRolls/{sala}`, fora de `rooms/`, porque no Realtime
  Database quem lê `rooms/{sala}` lê tudo abaixo dele. **Publique as regras novas.**
- Chat: `/r 2d6+3` ou `/r d20+5 vant Furtividade`.
- Regras: cada rolagem precisa ter `rolledById` igual a quem rolou, e só o mestre
  marca rolagem como secreta.
- Testes: `tests/dice-core.test.js` (9 testes: notação, limites, crítico, vantagem, `/r`).

**Etapa 5 — livro do mestre (feita):**
- A coluna da esquerda do mestre virou um livro em seis abas (`js/master-book.js`);
  a aba aberta é lembrada no aparelho.
- **Mapa**: mapas prontos em miniatura e **Meus mapas**: toda imagem enviada fica
  na conta (`users/{uid}/maps`, até 30) para as próximas mesas.
- **Peças**: caixa com as peças do kit de arte. Arrastar ou tocar põe no tabuleiro;
  inimigo e NPC ganham card em cena (a vida continua numa fonte só), objeto vira só
  peça. A lista "No tabuleiro" esconde/mostra cada peça para os jogadores e tira do
  mapa. Corrigido: soltar um card no mapa dependia do nome do tipo do arraste, que
  o navegador entrega em minúsculas.
- **Bestiário**: ★ num card em cena guarda o NPC como modelo na conta
  (`users/{uid}/bestiary`); dá para editar PV, CA, iniciativa e notas e pôr em cena
  de novo em qualquer mesa. CA e notas aparecem no card.
- **Cena**: título, narração e imagem que aparecem para os jogadores acima do
  tabuleiro (`rooms/{sala}/scene`, só o mestre grava). O jogador pode fechar; a
  cena volta quando o mestre mostra outra.
- **Notas**: notas privadas por mesa (`users/{uid}/notes/{sala}`), salvas sozinhas.
- **Regras**: as 15 condições do D&D 5e (regras de 2024) com busca, traduzidas e
  resumidas do [SRD 5.2.1](https://www.dndbeyond.com/srd) (fonte oficial,
  **clara**), que é CC-BY-4.0: a atribuição exigida aparece na própria aba e no README.
- Regras do Firebase: bestiário, mapas e notas só o dono lê; limites de tamanho.
  **Publique as regras novas (Firestore e Realtime Database).**
- Testes: `tests/book.test.js` (5 testes: condições, atribuição, busca, modelo).

**Etapa 6 — condições na peça com duração (feita):**
- Janela única de condições para jogador e NPC (`js/conditions-ui.js`): as 15
  condições do SRD com a regra resumida, mais Sangrando, Queimando, Abençoado e
  Protegido do kit. Cada uma pode durar 1, 2, 3, 5 ou 10 rodadas ou "até tirar";
  Exaustão tem nível de 1 a 6. Salva na hora; Esc fecha.
- **Selos na peça**: ícone do kit (ou sigla) e as rodadas que faltam, à esquerda
  do token, para todos verem (como as condições no token do D&D Beyond, citado na
  seção 1). Também nos cards do grupo, nos cards de NPC, na ficha do jogador e em "Em cena".
- **Somem sozinhas**: a cada rodada nova da batalha o mestre desconta 1 de cada
  duração; ao acabar, a condição sai e o chat avisa ("⏳ Rodada 3: acabou
  Envenenado em Lia"). O marcador `rooms/{sala}/conditionsRound` impede descontar
  duas vezes a mesma rodada (mestre com duas abas ou recarregando a página).
  Resolve a queixa do Roll20 de marcadores esquecidos ligados (seção 1).
- Formato: `conditions: [{ name, rounds, level? }]`; o campo antigo `status`
  continua com os nomes, e nomes antigos ("Paralizado", "Assustado") são
  convertidos para os oficiais.
- Testes: `tests/condition-state.test.js` (6 testes: formato antigo, limite,
  duração, exaustão, passagem de rodada, selo).
