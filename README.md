# ⚡ Prestô

Sistema web para quem presta serviço no local do cliente organizar a semana: agenda, ordens de serviço, clientes, endereços e orçamentos. Foi feito para um eletricista autônomo do litoral gaúcho, que trabalha com uma secretária e controlava tudo em papel e WhatsApp.

Projeto acadêmico do curso de Análise e Desenvolvimento de Sistemas da IENH. Antes se chamava *Tomada de Decisão*, e o repositório manteve o nome antigo (`agenda-eletrecista`).

## ✨ Funcionalidades

- 📅 **Agenda semanal** (segunda a domingo, 24 h): arrastar para remarcar uma atividade ou a OS inteira, aviso de conflito de horário, filtro por eletricista e destaque do dia e da hora atual. No celular vira uma lista por dia.
- 📋 **Ordens de serviço** com uma ou mais atividades, cada uma com tipo, data, horário, eletricista e status (agendada, concluída, cancelada). A OS pode ser impressa ou salva em PDF.
- 💰 **Orçamentos** com itens do catálogo ou avulsos, histórico de versões, exportação em PDF e aceite que gera a OS, com sugestão de horários livres na agenda.
- 👥 **Clientes e endereços**, com observações por endereço (o histórico do imóvel importa mais que o do cliente).
- 🧰 **Tipos de atividade** com duração e valor padrão; um tipo nunca é excluído, só desativado.
- 👤 **Usuários** com dois perfis, `secretaria` e `eletricista`. Os dois veem tudo, mas só a secretária cadastra, edita e exclui usuários. Cada eletricista tem uma cor na agenda.
- 🔠 Ajuste do tamanho da letra no menu.

## 📚 Repositórios do projeto

| Repositório | O que tem |
|-------------|-----------|
| [agenda-eletrecista](https://github.com/LuizKirsch/agenda-eletrecista) | Este: código do sistema (API + frontend) e deploy |
| [agenda-eletrecista-obsidian](https://github.com/LuizKirsch/agenda-eletrecista-obsidian) | Documentação em um vault do Obsidian: requisitos (RF), regras de negócio (RN), domínio, diagramas e decisões de arquitetura. Comece por `00 - Visão Geral.md` |
| [agenda-eletrecista-cypress](https://github.com/LuizKirsch/agenda-eletrecista-cypress) | Testes E2E com Cypress (20 cenários), rodando no GitHub Actions contra o ambiente dev |

## 🛠️ Stack

| Camada | Tecnologias |
|--------|-------------|
| Backend | Node.js 22, Express 5, Sequelize + sequelize-cli, JWT em cookie httpOnly, bcryptjs |
| Banco | MySQL 8 em produção, SQLite opcional no desenvolvimento |
| Frontend | React 19, React Router, Vite |
| Infra | VPS Ubuntu, Docker Compose, Caddy (HTTPS automático), deploy pelo GitHub Actions |

## 🚀 Rodando localmente

Pré-requisito: Node.js 20 ou mais novo. MySQL é opcional, dá para usar SQLite.

```bash
npm install
npm --prefix client install
cp .env.example .env
```

Preencha o `.env`. O mínimo:

```env
JWT_SECRET=um-valor-longo-e-aleatorio

# Usuário inicial (perfil secretaria), criado pela migration
SECRETARIA_NOME=Maria
SECRETARIA_LOGIN=maria
SECRETARIA_SENHA=troque-esta-senha

# Para usar SQLite em vez de MySQL:
DB_DIALECT=sqlite
DB_STORAGE=dev.sqlite
```

Para gerar o `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Crie o banco e suba tudo:

```bash
npm run db:migrate
npm run dev
```

A API sobe em `http://localhost:3000` e o Vite em `http://localhost:5173`, com proxy de `/api` para a API. Entre com o usuário da secretária definido no `.env`; o eletricista é cadastrado pela tela de Usuários.

Para testar o build de produção sem Docker:

```bash
npm run build   # gera client/dist
npm start       # Express serve a API e o frontend na porta 3000
```

## 📜 Scripts

| Script | O que faz |
|--------|-----------|
| `npm run dev` | API (nodemon) e frontend (Vite) juntos |
| `npm start` | Sobe o servidor |
| `npm run build` | Instala as dependências do frontend e gera o build |
| `npm run db:migrate` | Aplica as migrations |
| `npm run db:migrate:undo` | Desfaz a última migration |
| `node services/recomendacao.test.js` | Testes da recomendação de horários do orçamento |

## 🧪 Testes

- **E2E:** ficam no repositório [agenda-eletrecista-cypress](https://github.com/LuizKirsch/agenda-eletrecista-cypress). Lá estão os cenários, o relatório e como rodar contra o ambiente dev ou contra este código localmente (com SQLite descartável).
- **Unitário:** `services/recomendacao.test.js` cobre o algoritmo que sugere horários livres ao aceitar um orçamento.

## 🌐 Deploy

Cada push na `develop` atualiza o ambiente dev e cada push na `main` atualiza a produção ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). O workflow entra na VPS por SSH, roda o deploy e confere se o site respondeu.

Na VPS, o Caddy é o único container com portas abertas (80 e 443) e emite o certificado HTTPS. O app (Express servindo a API e o build do React) e o MySQL rodam em containers, e o banco fica numa rede interna sem acesso de fora. As migrations rodam sozinhas a cada subida do container.

O passo a passo para montar a VPS do zero está em [`DEPLOY.md`](DEPLOY.md).

## 🗂️ Estrutura

```
├── app.js             # Express: API em /api, /health e o frontend buildado
├── server.js          # Ponto de entrada
├── config/            # Configuração do Sequelize
├── migrations/        # Estrutura do banco (a primeira cria a secretária)
├── models/            # Models Sequelize e associações
├── routes/            # URL → controller
├── controllers/       # Recebe a requisição, valida e chama o service
├── services/          # Regras de negócio
├── middlewares/       # Autenticação, permissão da secretária e erros
├── deploy/proxy/      # Caddy (proxy reverso) da VPS
├── Dockerfile         # Build do frontend + imagem da API
├── docker-compose.yml # App + MySQL
└── client/            # Frontend React (Vite)
    └── src/
        ├── pages/     # Telas
        └── agenda/    # Grade semanal, lista do celular e modais de OS
```

## 🔌 API

Todas as rotas ficam em `/api` e, exceto `/auth/login`, exigem sessão. As rotas de escrita em `/usuarios` são só da secretária.

| Recurso | Rotas |
|---------|-------|
| Auth | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| Usuários | `GET /usuarios` · `POST /usuarios` · `PUT /usuarios/:id` · `DELETE /usuarios/:id` |
| Clientes | `GET /clientes` · `POST /clientes` · `GET /clientes/:id` · `PUT /clientes/:id` · `DELETE /clientes/:id` · `POST /clientes/:id/enderecos` |
| Endereços | `GET /enderecos/:id` · `PUT /enderecos/:id` · `DELETE /enderecos/:id` |
| Observações do endereço | `GET /enderecos/:id/observacoes` · `POST /enderecos/:id/observacoes` · `PUT /enderecos/:id/observacoes/:observacaoId` · `DELETE /enderecos/:id/observacoes/:observacaoId` |
| Tipos de atividade | `GET /tipos-atividade` · `POST /tipos-atividade` · `PUT /tipos-atividade/:id` · `PATCH /tipos-atividade/:id/situacao` |
| Agenda | `GET /agenda` |
| Ordens de serviço | `POST /os` · `GET /os/:id` · `PUT /os/:id` · `DELETE /os/:id` · `POST /os/:id/deslocar` · `POST /os/:id/concluir` |
| Atividades da OS | `PATCH /atividades-os/:id/horario` · `PATCH /atividades-os/:id/status` · `DELETE /atividades-os/:id` |
| Orçamentos | `GET /orcamentos` · `POST /orcamentos` · `GET /orcamentos/:id` · `PUT /orcamentos/:id` · `DELETE /orcamentos/:id` · `GET /orcamentos/:id/versoes` · `GET /orcamentos/:id/versoes/:numero` · `POST /orcamentos/:id/recomendar` · `POST /orcamentos/:id/aceitar` · `POST /orcamentos/:id/recusar` |

Erros voltam sempre como `{ "erro": "mensagem" }`. Fora de `/api` existe `GET /health`, para checar se o servidor está no ar.
