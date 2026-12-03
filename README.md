# 🎲 Mesa RPG — Mesa Virtual de RPG Online

Plataforma web para jogar RPG de mesa online em tempo real: o **mestre** controla o mapa, os NPCs e o combate, e os **jogadores** acompanham tudo pelo navegador, com ficha de personagem, chat e rolagem de dados sincronizados.

## ✨ Funcionalidades

- **Contas e perfil**: cadastro com apelido e senha, avatar e perfil global.
- **Salas com código**: o mestre cria uma sala e compartilha um código de 5 caracteres com os jogadores.
- **Painel do mestre**
  - Carregar mapa, desenhar sobre ele e posicionar tokens (aliados, inimigos, NPCs) arrastando com o mouse.
  - Ver e ajustar em tempo real o HP das fichas dos jogadores.
  - Adicionar NPCs (hostil, neutro ou amigável) a partir de modelos prontos.
- **Meus personagens**: o jogador cria e guarda personagens na conta (foto, atributos, CA, vida, mana, ataques, magias, itens e história), baixa uma cópia em arquivo e importa em qualquer aparelho. No lobby escolhe qual levar para a mesa e, no fim, guarda o progresso de volta.
- **Mesa com o mesmo esqueleto para mestre e jogador**: grupo em cima, ficha ou livro do mestre à esquerda, tabuleiro no centro, dados e conversa à direita, quem está em cena embaixo; no celular tudo empilha.
- **Ficha na mesa**: atributos com modificador (um toque rola o teste), ações de um toque com o bônus aplicado, mana gasta nas magias, poções que curam; a iniciativa usa a Destreza.
- **Contra "espertinhos"**: o mestre confere e aprova cada ficha; qualquer mudança na construção do personagem durante a mesa (atributo, vida máxima, ataque, item novo) aparece no chat para todos, e as regras do Firestore impedem o jogador de se aprovar sozinho ou ficar com vida acima da máxima.
- **Sistema de combate**
  - Fase de iniciativa (NPCs rolam automaticamente, jogadores rolam 1d20 + modificador).
  - Ordem de turnos com rodadas, que o mestre pode reordenar arrastando.
  - Detecção de habilidades pelo chat (ex.: escrever "lanço bola de fogo" dispara a habilidade correspondente), com cálculo e aplicação de dano.
- **Bandeja de dados** com vantagem/desvantagem, crítico e falha destacados, notação livre (`1d20+1d4+3`), comando `/r` no chat, registro público de quem rolou o quê e **rolagem secreta do mestre**.
- **Chat em tempo real** com registro de alterações de ficha.
- **Efeitos sonoros retrô** gerados por código (`tools/audio/gerar_sons.py`): dados com crítico e falha, magias por elemento, turnos, dano, cura e vitória, com botão de mudo lembrado entre as páginas.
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
│   ├── battle.js       # Iniciativa, turnos e resolução de ações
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
│   ├── sounds.js       # Efeitos sonoros
│   ├── assets.js       # Catálogo das imagens (retratos, mapas, ícones)
│   └── utils.js        # Escape de HTML / renderização segura
├── css/                # Estilos por módulo (table.css = disposição da mesa)
├── tests/              # Testes automatizados (npm test)
├── public/img/         # Kit de arte em pixel art (tokens, mapas, UI, VFX)
├── public/sounds/retro/ # Sons retrô (gerados por tools/audio/gerar_sons.py)
├── tools/audio/        # Sintetizador do pacote de sons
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

Para rodar os testes: `npm test` (usa o executor de testes do próprio Node, sem dependências).

### Regras de segurança

Publique as regras da pasta `firebase/` no seu projeto (pelo Console ou pela Firebase CLI):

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
- [ ] Testes da iniciativa
- [ ] Separar o JavaScript embutido nos HTML em módulos
- [x] Layout responsivo para celular
- [ ] Deploy com Firebase Hosting a partir de `dist/`
