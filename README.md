# 🎲 Mesa RPG — Mesa Virtual de RPG Online

Plataforma web para jogar RPG de mesa online em tempo real: o **mestre** controla o mapa, os NPCs e o combate, e os **jogadores** acompanham tudo pelo navegador, com ficha de personagem, chat e rolagem de dados sincronizados.

## ✨ Funcionalidades

- **Contas e perfil**: cadastro com apelido e senha, avatar e perfil global.
- **Salas com código**: o mestre cria uma sala e compartilha um código de 5 caracteres com os jogadores.
- **Painel do mestre**
  - Carregar mapa, desenhar sobre ele e posicionar tokens (aliados, inimigos, NPCs) arrastando com o mouse.
  - Ver e ajustar em tempo real o HP das fichas dos jogadores.
  - Adicionar NPCs (hostil, neutro ou amigável) a partir de modelos prontos.
  - **Livro do mestre** em abas: mapas prontos e "meus mapas" (toda imagem enviada fica guardada), **caixa de peças** do kit de arte para arrastar ao tabuleiro, **bestiário** salvo na conta (★ num NPC guarda o modelo com CA e notas), **cena** com título, narração e imagem que aparece para os jogadores, **notas privadas** por mesa e as **condições do D&D 5e** (SRD 5.2.1) com busca.
- **Meus personagens**: o jogador cria e guarda personagens na conta (foto, atributos, CA, vida, mana, ataques, magias, itens e história), baixa uma cópia em arquivo e importa em qualquer aparelho. No lobby escolhe qual levar para a mesa e, no fim, guarda o progresso de volta.
- **Mesa com o mesmo esqueleto para mestre e jogador**: grupo em cima, ficha ou livro do mestre à esquerda, tabuleiro no centro, dados e conversa à direita, quem está em cena embaixo; no celular tudo empilha.
- **Ficha na mesa**: atributos com modificador (um toque rola o teste), ações de um toque com o bônus aplicado, mana gasta nas magias, poções que curam; a iniciativa usa a Destreza.
- **Contra "espertinhos"**: o mestre confere e aprova cada ficha; qualquer mudança na construção do personagem durante a mesa (atributo, vida máxima, ataque, item novo) aparece no chat para todos, e as regras do Firestore impedem o jogador de se aprovar sozinho ou ficar com vida acima da máxima.
- **Combate em ordem, sem confusão**
  - **Chamada de iniciativa**: o mestre aperta um botão, os NPCs do mapa rolam sozinhos e os jogadores rolam **um de cada vez** (ordem alfabética). Todo mundo vê quem está rolando e quem está na fila. Se alguém sumir, o mestre rola por ele.
  - **Turnos**: o mestre começa o combate e aparece a lista clara de quem joga, do maior total para o menor. Na sua vez o jogador age e aperta **Fim do turno**; ao voltar ao primeiro começa a rodada seguinte. Fora da vez, a mesa não deixa agir.
  - **Ataque e magia com alvo**: "lanço bola de fogo no esqueleto" (ou pela ficha, escolhendo em "Em quem?") rola o dano e o mestre aplica na hora: o esqueleto de 20 de vida que leva 36 cai, sai da ordem e do mapa. Magias de cura recuperam vida.
  - **Acertar antes do dano (regras do D&D 5e)**: ataque com arma ou magia de ataque rola **d20 + acerto contra a CA** do alvo (20 natural é crítico e dobra os dados; 1 natural erra). Magias como Bola de Fogo pedem um **teste de resistência** (o mestre rola o d20 do alvo contra a CD de quem lançou; passou, leva metade ou nada). Depois entram **resistência (½), imunidade (0) e vulnerabilidade (×2)** ao tipo de dano. Na ficha, cada ataque tem "Acerto" (vazio = proficiência + FOR ou DES) e tipo de dano; cada magia tem "Como acerta". O NPC ganha CA na criação e a janela **Defesas** (CA, bônus nos testes e tipos de dano), que vai junto para o bestiário.
  - **NPCs são peças do mestre**: um toque numa peça do mapa abre o menu do alvo (**Dano, Cura, Escudo, Status, Editar**). O mestre escolhe quem age, usa as **ações salvas** no card do NPC (Mordida 2d6+3 +6 acerto, Sopro de Fogo 4d6 teste de DES CD 13) ou cria uma na hora e guarda. Na vez do NPC aparece **"Agir com Dragãozinho"**: escolhe o alvo e pronto. As ações vão junto para o bestiário.
  - **O jogador rola o próprio teste**: quando um NPC pede um teste de resistência, aparece para o jogador "Role Destreza contra CD 13"; se ele não rolar em 30 segundos, o mestre rola por ele.
  - **Escudo = vida temporária** (regra do 5e): absorve o dano antes da vida e não soma com outro escudo (fica o maior). Aparece como 🛡️ na ficha, no grupo e no card.
  - Cada mudança passa por uma transação no Realtime Database, então dois cliques ao mesmo tempo não se atropelam.
  - **Condições com duração**: o mestre põe Envenenado por 3 rodadas, Caído até levantar, Exaustão nível 2...; a peça mostra o ícone e as rodadas que faltam, e a condição some sozinha quando acaba, com aviso no chat.
- **Bandeja de dados** com vantagem/desvantagem, crítico e falha destacados, notação livre (`1d20+1d4+3`), comando `/r` no chat, registro público de quem rolou o quê e **rolagem secreta do mestre**.
- **A mesa sabe quem rola**: a bandeja mostra "Rolando como Lia · Maga nv 3", e ao digitar "bola" no chat ou no "Para quê?" aparecem as magias, ataques e testes da sua ficha com o dano salvo (Bola de Fogo · 8d6 · 3 de mana). Escolher já rola, gasta a mana e avisa o mestre.
- **Chat em tempo real** com registro de alterações de ficha.
- **Efeitos sonoros retrô** gerados por código (`tools/audio/gerar_sons.py`): dados com crítico e falha, magias por elemento, turnos, dano, cura e vitória, tocados para a mesa toda: quando um jogador lança Bola de Fogo, todos ouvem o fogo; crítico e falha dos outros também soam.
- **Trilha sonora 8-bit** composta para o portal e tocada por um sintetizador no navegador (Web Audio API), sem arquivo de áudio: cada mapa pronto tem a sua música, a batalha troca para a música de batalha, e todos na mesa ouvem o mesmo trecho ao mesmo tempo. O mestre pode fixar uma música ou deixar em silêncio. O botão **Som** abre volume geral, de música e de efeitos, que cada pessoa ajusta do seu jeito.
- **Arte em pixel art** própria: retratos de heróis, inimigos e NPCs nos tokens, mapas prontos, ícones de dados e ilustrações de interface.

## 🛠️ Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Front-end | HTML, CSS e JavaScript (ES Modules), sem framework |
| Build | [Vite](https://vitejs.dev/) (multi-página) |
| Autenticação | Firebase Authentication |
| Dados persistentes (salas, fichas, perfis) | Cloud Firestore |
| Sincronização em tempo real (chat, mapa, combate, presença) | Firebase Realtime Database |

## 📁 Estrutura

```
├── index.html          # Login e cadastro
├── lobby.html          # Sala de espera
├── master.html         # Painel do mestre
├── player.html         # Painel do jogador
├── profile.html        # Edição de perfil
├── personagens.html    # Meus personagens (criar, editar, exportar, importar)
├── js/
│   ├── firebase.js     # Inicialização do Firebase (lê variáveis do .env)
│   ├── auth.js         # Login, cadastro e perfil
│   ├── room.js         # Criação/entrada em salas e presença
│   ├── chat.js         # Chat e envio de rolagens
│   ├── combat-core.js  # Iniciativa e turnos (funções puras)
│   ├── combat.js       # Painel de combate e sincronização da mesa
│   ├── battle.js       # Ataques e magias: alvo, dano e cura
│   ├── targets.js      # Achar o alvo no texto, vida depois do golpe (funções puras)
│   ├── rules5e.js      # Acerto x CA, teste de resistência, crítico e tipos de dano (funções puras)
│   ├── defenses-modal.js # Janela "Defesas" do NPC
│   ├── npc-actions.js  # Ações salvas do NPC (funções puras)
│   ├── master-action.js # Menu do mestre para uma peça: dano, cura, escudo, status
│   ├── save-prompt.js  # Aviso "role seu teste de resistência" para o jogador
│   ├── target-picker.js # Janela "Em quem?"
│   ├── map.js          # Mapa, desenho e tokens
│   ├── master.js       # Ferramentas do mestre
│   ├── sheet.js        # Ficha de personagem na mesa
│   ├── character.js    # Modelo do personagem: limites, arquivo, registro de alterações
│   ├── character-editor.js # Formulário da ficha (página e mesa)
│   ├── characters-store.js # Personagens salvos na conta (Firestore)
│   ├── vitals.js       # Vida numa fonte só: ficha/NPC → peça no mapa
│   ├── dice-core.js    # Notação, rolagem, vantagem e crítico (funções puras)
│   ├── dice.js         # Animação e compatibilidade
│   ├── dice-tray.js    # Bandeja de dados (mestre e jogador)
│   ├── dice-log.js     # Registro público e rolagens secretas
│   ├── action-suggest.js # Sugestões da ficha ao digitar (funções puras)
│   ├── suggest-ui.js   # Lista de sugestões presa a um campo (chat e bandeja)
│   ├── master-book.js  # Livro do mestre (mapas, peças, bestiário, cena, notas, regras)
│   ├── bestiary.js     # Modelo de NPC do bestiário (funções puras)
│   ├── conditions.js   # Condições do SRD 5.2.1 resumidas em português
│   ├── condition-state.js # Condições aplicadas, duração em rodadas (funções puras)
│   ├── conditions-ui.js # Janela de condições e selos na peça
│   ├── scene-view.js   # Cena mostrada aos jogadores acima do tabuleiro
│   ├── sounds.js       # Efeitos sonoros
│   ├── music-core.js   # Partituras → notas, posição no loop (funções puras)
│   ├── music-tracks.js # As 12 músicas (composições originais)
│   ├── music.js        # Sintetizador 8-bit (Web Audio)
│   ├── music-room.js   # Música da mesa sincronizada pelo Realtime Database
│   ├── assets.js       # Catálogo das imagens (retratos, mapas, ícones)
│   └── utils.js        # Escape de HTML / renderização segura
├── css/                # Estilos por módulo (table.css = disposição da mesa)
├── tests/              # Testes automatizados (npm test)
├── public/img/         # Kit de arte em pixel art (tokens, mapas, UI, VFX)
├── public/sounds/retro/ # Sons retrô (gerados por tools/audio/gerar_sons.py)
├── tools/audio/        # Sintetizador do pacote de sons
├── tools/maps/         # Importa mapas prontos novos (docs/arte/MAPAS_NOVOS.md)
├── docs/arte/          # Guia de prompts e catálogo visual do kit de arte
├── docs/audio/         # Análise dos sons do portal
└── firebase/           # Regras de segurança (Firestore, Realtime DB, Storage)
```

## 🚀 Como rodar localmente

**Pré-requisitos:** Node.js 18+ e um projeto no [Firebase Console](https://console.firebase.google.com/) com Authentication (e-mail/senha), Firestore e Realtime Database ativados.

```bash
# 1. Instale as dependências
npm install

# 2. Configure as credenciais do Firebase
cp .env.example .env
# edite o .env com os dados do seu projeto

# 3. Rode o servidor de desenvolvimento
npm run dev
```

Para gerar a versão de produção: `npm run build` (saída em `dist/`).

Para rodar os testes: `npm test` (usa o executor de testes do próprio Node, sem dependências). As regras de segurança têm testes próprios no emulador do Firebase: `npm run test:regras` (precisa de Java).

### Testar sem mexer no banco real

Dá para jogar uma mesa inteira no seu computador, com mestre e jogadores em abas diferentes, usando os emuladores do Firebase:

```bash
npm run emuladores   # num terminal (precisa de Java)
npm run dev:local    # em outro terminal
```

Os dados ficam só na memória do emulador e somem quando ele fecha.

### Regras de segurança

Publique as regras da pasta `firebase/` no seu projeto. O jeito mais rápido é um comando só:

```bash
npm run deploy:regras
```

Ele lê o projeto do `.env` (`VITE_FIREBASE_PROJECT_ID`), pede o login do Google na primeira vez e publica as regras do Firestore e do Realtime Database. Não precisa instalar a Firebase CLI. Também dá para colar os arquivos no Console do Firebase.

- `firestore.rules`: perfis, salas e fichas
- `database.rules.json`: chat, mapa, presença e estado de batalha
- `storage.rules`: uploads de avatares e mapas

## 🔒 Segurança

- Todo conteúdo enviado por usuários (mensagens, apelidos, nomes de tokens) é escapado antes de ser renderizado, para evitar XSS.
- As regras do Realtime Database limitam a escrita de cada caminho: só o mestre altera o mapa, cada jogador escreve apenas a própria presença e mensagens de chat não podem ser editadas depois de enviadas.
- Rolagens não podem ser assinadas em nome de outra pessoa, e o resultado das rolagens secretas do mestre fica num caminho que só ele lê (`masterRolls`).

## 🗺️ Próximos passos

- [x] Testes automatizados do modelo de personagem (`tests/character.test.js`)
- [x] Testes da lógica de dados (`tests/dice-core.test.js`)
- [x] Testes das condições e do bestiário (`tests/book.test.js`, `tests/condition-state.test.js`)
- [x] Testes da iniciativa e dos turnos (`tests/combat-core.test.js`)
- [x] Testes das regras de acerto e dano (`tests/rules5e.test.js`)
- [x] Testes das ações do NPC e do escudo (`tests/npc-actions.test.js`)
- [ ] Ação Esquivar (atacantes com desvantagem) e proficiência em testes de resistência
- [ ] Separar o JavaScript embutido nos HTML em módulos
- [x] Layout responsivo para celular
- [ ] Deploy com Firebase Hosting a partir de `dist/`

## 📜 Créditos e licenças

As condições do livro do mestre (`js/conditions.js`) foram traduzidas e resumidas a partir do SRD 5.2.1; o texto não é a redação oficial. As regras de acerto, testes de resistência e tipos de dano (`js/rules5e.js`) seguem o mesmo SRD 5.2.1 (licença CC-BY-4.0).

> This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

A arte em pixel art e os sons foram feitos para este projeto.
