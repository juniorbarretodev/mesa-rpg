# 🎲 Mesa RPG — Mesa Virtual de RPG Online

[![CI](https://github.com/juniorbarretodev/mesa-rpg/actions/workflows/ci.yml/badge.svg)](https://github.com/juniorbarretodev/mesa-rpg/actions/workflows/ci.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-f7df1e?logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-Auth_·_Firestore_·_Realtime_DB-ffca28?logo=firebase&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Vercel](https://img.shields.io/badge/deploy-Vercel-000?logo=vercel)

Plataforma web para jogar RPG de mesa online em tempo real: o **mestre** controla o mapa, os NPCs e o combate, e os **jogadores** acompanham tudo pelo navegador, com ficha de personagem, chat e rolagem de dados sincronizados.

**▶ Demo:** https://mesa-rpg-olive.vercel.app (crie uma conta com qualquer apelido, crie uma mesa e entre como jogador numa janela anônima, com outro apelido)

![Mesa do mestre em combate: ordem de iniciativa, tabuleiro com heróis e monstros, dados e registro](docs/img/mestre.webp)

> *English summary at the end.*

## 📸 Telas

| Jogador na mesa | Celular |
| --- | --- |
| ![Painel do jogador: ficha com vida e mana, vez dele no combate, bandeja de dados](docs/img/jogador.webp) | ![Mesa no celular: grupo, ordem do combate e tabuleiro empilhados](docs/img/celular.webp) |

| Menu do mestre numa peça | Entrada |
| --- | --- |
| ![Menu do mestre ao tocar numa peça: quem age, dano, tipo, jogada de ataque](docs/img/menu-peca.webp) | ![Tela de entrada com arte em pixel art de uma taverna](docs/img/entrada.webp) |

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
| Hospedagem e função de servidor (envio de imagens) | Vercel (site estático + função em `api/`); pronto também para a Netlify |
| Imagens (mapas e fotos) | ImgBB, sempre pela função do servidor |
| Testes | `node --test` (unidade), emulador do Firebase (regras), Playwright (fluxos no navegador) |
| Integração contínua | GitHub Actions |

## 📁 Estrutura

```
├── index.html          # Login e cadastro
├── lobby.html          # Sala de espera
├── master.html         # Painel do mestre
├── player.html         # Painel do jogador
├── profile.html        # Edição de perfil
├── personagens.html    # Meus personagens (criar, editar, exportar, importar)
├── server/
│   └── upload-core.js  # Envio de imagens: confere o login e envia ao ImgBB (sem depender da hospedagem)
├── api/
│   └── upload.js       # Função do Vercel em /api/upload (usa server/upload-core.js)
├── netlify/functions/
│   └── upload.mjs      # A mesma função no formato da Netlify
├── netlify.toml        # Build, funções e cache na Netlify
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
│   ├── upload.js       # Envio de imagens: reduz no navegador e manda para /api/upload
│   ├── image-fit.js    # Contas do envio (tamanho, base64) — funções puras
│   └── utils.js        # Escape de HTML / renderização segura
├── css/                # Estilos por módulo (table.css = disposição da mesa)
├── tests/              # Testes automatizados (npm test)
├── public/img/         # Kit de arte em pixel art (tokens, mapas, UI, VFX)
├── public/sounds/retro/ # Sons retrô (gerados por tools/audio/gerar_sons.py)
├── tools/audio/        # Sintetizador do pacote de sons
├── tools/maps/         # Importa mapas prontos novos (docs/arte/MAPAS_NOVOS.md)
├── docs/arte/          # Guia de prompts e catálogo visual do kit de arte
├── docs/audio/         # Análise dos sons do portal
├── docs/img/           # Capturas de tela do README
├── docs/historico/     # Instruções da primeira versão (guardadas como registro)
├── .github/workflows/  # CI: testes, build e regras no emulador
└── firebase/           # Regras de segurança (Firestore e Realtime Database)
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

Para rodar os testes: `npm test` (usa o executor de testes do próprio Node, sem dependências). As regras de segurança têm testes próprios no emulador do Firebase: `npm run test:regras` (precisa de Java). O GitHub Actions roda os dois e o build a cada push na `main` e em todo pull request.

### Testar sem mexer no banco real

Dá para jogar uma mesa inteira no seu computador, com mestre e jogadores em abas diferentes, usando os emuladores do Firebase:

```bash
npm run emuladores   # num terminal (precisa de Java)
npm run dev:local    # em outro terminal
```

Os dados ficam só na memória do emulador e somem quando ele fecha. O site local usa as mesmas regras de segurança da produção, então um erro de permissão aparece aqui antes de chegar aos jogadores.

Rodando local não existe a função `/api/upload`; para testar o envio de imagens, ponha uma chave de teste em `VITE_IMGBB_API_KEY` no `.env` (ela só é usada em desenvolvimento e não entra no build).

### Publicar no Vercel (onde o site está hoje)

O Vercel reconhece o Vite e a pasta `api/` sozinho. Em **Settings → Environment Variables**, cadastre:

| Variável | Para quê |
| --- | --- |
| `VITE_FIREBASE_*` (as do `.env.example`) | Configuração do Firebase no site |
| `IMGBB_API_KEY` | Chave do ImgBB, usada **só** pela função de envio (sem `VITE_`, não vai para o navegador) |

A função usa a `VITE_FIREBASE_API_KEY` (ou `FIREBASE_API_KEY`) para conferir o login de quem envia. O plano grátis do Vercel (Hobby) é para uso pessoal e não comercial.

### Publicar na Netlify (mudança planejada)

O plano grátis da Netlify permite uso comercial, com limite de 300 créditos por mês (cada publicação em produção gasta 15). O `netlify.toml` já diz como fazer o build e onde está a função de envio de imagens.

1. Na Netlify, **Add new project → Import an existing project** e escolha este repositório no GitHub. Build, pasta `dist` e funções vêm do `netlify.toml`.
2. Em **Site configuration → Environment variables**, cadastre:

   | Variável | Para quê |
   | --- | --- |
   | `VITE_FIREBASE_*` (as do `.env.example`) | Configuração do Firebase no site (o build precisa delas) |
   | `IMGBB_API_KEY` | Chave do ImgBB, usada **só** pela função de envio (sem `VITE_`, não vai para o navegador) |

   A função usa a `VITE_FIREBASE_API_KEY` (ou `FIREBASE_API_KEY`) para conferir o login de quem envia, então deixe essa variável valendo também para as funções.
3. Se o build parar na **varredura de segredos** apontando a chave do Firebase: a chave web do Firebase é pública por natureza (quem protege os dados são as regras de segurança). Cadastre `SECRETS_SCAN_SMART_DETECTION_OMIT_VALUES` com o valor que o log apontar e publique de novo.
4. No Firebase, em **Authentication → Settings → Authorized domains**, adicione o endereço novo.

Cada publicação em produção gasta créditos; prévias de pull request não gastam. Juntar as mudanças e fazer merge na `main` poucas vezes por semana mantém a conta folgada.

### Regras de segurança

Publique as regras da pasta `firebase/` no seu projeto. O jeito mais rápido é um comando só:

```bash
npm run deploy:regras
```

Ele lê o projeto do `.env` (`VITE_FIREBASE_PROJECT_ID`), pede o login do Google na primeira vez e publica as regras do Firestore e do Realtime Database. Não precisa instalar a Firebase CLI. Também dá para colar os arquivos no Console do Firebase.

- `firestore.rules`: perfis, salas, fichas e o livro do mestre
- `database.rules.json`: chat, dados, mapa, presença, combate, pedidos de dano e testes de resistência

## 🔒 Segurança

- Todo conteúdo enviado por usuários (mensagens, apelidos, nomes de tokens) é escapado antes de ser renderizado, para evitar XSS; os botões da ficha usam `data-*` em vez de montar JavaScript no HTML.
- **Nenhuma chave de serviço externo no navegador**: o envio de imagens passa por uma função do servidor (`server/upload-core.js`), que confere o token do Firebase de quem está logado e só então usa a chave do ImgBB, guardada nas variáveis da hospedagem.
- **O mestre é a autoridade da mesa**: o jogador não muda a vida de ninguém; ele cria um pedido (`rooms/{sala}/actions`) e o mestre aplica. Testes de resistência são pedidos pelo mestre e só o alvo responde, uma vez.
- As regras do Realtime Database limitam cada caminho: só o mestre altera mapa, NPCs, cena e música; o jogador move só a própria peça; o chat aceita só tipos conhecidos e o aviso de "sistema" só vem do mestre; mensagens não podem ser editadas depois de enviadas.
- No Firestore, salas, jogadores e perfis abrem pelo id, mas **não podem ser listados** (ninguém garimpa códigos de mesa); o jogador não se aprova nem passa da vida máxima, e o mestre só altera vida, escudo, condições, recursos e a conferência.
- Rolagens não podem ser assinadas em nome de outra pessoa, e o resultado das rolagens secretas do mestre fica num caminho que só ele lê (`masterRolls`).
- As regras têm testes automatizados no emulador oficial (`tests/regras/`), que rodam no CI.

**Limites conhecidos** (decisões conscientes para uma mesa entre amigos):

- O estado do combate (`battleState`) pode ser escrito por qualquer pessoa presente na mesa, porque cada jogador rola a própria iniciativa e passa a própria vez; a interface só deixa agir na sua vez, mas a regra não confere a ordem.
- O login usa apelido e senha: por baixo, o apelido vira um e-mail interno do Firebase Authentication, então não há recuperação de senha por e-mail.
- As imagens enviadas ao ImgBB ficam num endereço público (quem tem o link vê).

## 🧠 Decisões técnicas

- **Sem framework, com ES Modules + Vite (multi-página)**: cada tela é uma página, e a lógica fica em módulos pequenos. O Vite cuida do build e das variáveis de ambiente.
- **Dois bancos com papéis diferentes**: o Firestore guarda o que precisa durar (perfis, fichas, personagens, bestiário); o Realtime Database cuida do que muda a cada segundo (chat, mapa, combate, presença), com latência menor e transações para dois cliques simultâneos não se atropelarem.
- **Regras do jogo em funções puras**: acerto contra CA, crítico, testes de resistência, resistência e vulnerabilidade (`rules5e.js`), iniciativa e turnos (`combat-core.js`), notação de dados (`dice-core.js`) não tocam na tela nem no banco. Por isso dá para testar cada regra do D&D 5e isoladamente (98 testes de unidade).
- **Mestre como autoridade**: em vez de confiar no navegador de cada jogador, o jogador pede e o mestre aplica. Isso deixa as regras de segurança simples e o resultado igual para todos.
- **Segurança testada, não só escrita**: 19 testes rodam as regras no emulador do Firebase, e o site local usa as mesmas regras da produção.
- **Leitura limitada em tempo real**: chat e registro de dados assinam só as últimas entradas (`limitToLast`), então uma campanha longa não deixa a mesa lenta.
- **Áudio sem arquivos de música**: a trilha 8-bit é tocada por um sintetizador em Web Audio a partir de partituras em código, sincronizada pelo relógio do servidor.

## 🗺️ Próximos passos

- [x] Testes automatizados do modelo de personagem, dados, condições, bestiário, iniciativa, regras de acerto e ações do NPC
- [x] Testes das regras de segurança no emulador e CI no GitHub Actions
- [x] Layout responsivo para celular
- [x] Deploy no Vercel com função de servidor para imagens (pronto também para a Netlify)
- [ ] Atualizar o SDK do Firebase (v10 → v13) para zerar os alertas do `npm audit` (vêm de dependências que o SDK usa só no Node)
- [ ] Grimório para Mago, Patrulheiro e Aventureiro (hoje caem no do Guerreiro)
- [ ] Ação Esquivar (atacantes com desvantagem) e proficiência em testes de resistência
- [ ] Separar o JavaScript embutido nos HTML em módulos
- [ ] Testes de ponta a ponta (Playwright) no CI

## 📜 Créditos e licenças

As condições do livro do mestre (`js/conditions.js`) foram traduzidas e resumidas a partir do SRD 5.2.1; o texto não é a redação oficial. As regras de acerto, testes de resistência e tipos de dano (`js/rules5e.js`) seguem o mesmo SRD 5.2.1 (licença CC-BY-4.0).

> This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

A arte em pixel art e os sons foram feitos para este projeto.

---

## 🇬🇧 In English

**Mesa RPG** is a real-time virtual tabletop for playing RPGs in the browser. The game master controls the map, NPCs and combat; players join with a 5-letter code and get a character sheet, dice tray and chat that stay in sync for everyone.

- **Stack:** vanilla JavaScript (ES Modules) + Vite, Firebase Authentication, Cloud Firestore (persistent data) and Realtime Database (live table state), deployed on Vercel (Netlify-ready) with a serverless function for image uploads.
- **Game rules:** attack rolls vs. AC, critical hits, saving throws, damage resistance/immunity/vulnerability and temporary HP, following the D&D 5e SRD 5.2.1 and written as pure, unit-tested functions.
- **Security:** the GM is the authority (players request, the GM applies); Firebase security rules are covered by automated tests on the official emulator; third-party API keys never reach the browser.
- **Quality:** 98 unit tests + 19 security-rule tests running on GitHub Actions; original pixel art, sound effects and an 8-bit soundtrack synthesized with the Web Audio API.

Live demo: https://mesa-rpg-olive.vercel.app
