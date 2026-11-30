# News Bot - IA & CiberSegurança

Sistema web completo para agregação automática de notícias sobre **Inteligência Artificial** e **CiberSegurança**.

## 🚀 Funcionalidades

- **Coleta automática** de múltiplas fontes RSS (a cada 30 min)
- **Filtragem inteligente** por relevância (IA + Cybersec) com scoring
- **Interface web responsiva** com tema claro/escuro
- **Busca e filtros** avançados (categoria, tags, data, relevância)
- **Categorização automática**: IA, CYBERSEC, BOTH (interseção)
- **API REST** documentada com Swagger/OpenAPI
- **Dashboard de estatísticas** com gráficos e métricas
- **Gerenciamento de fontes** via interface admin
- **Endpoint de cron protegido** para coleta manual via CI/CD
- **26+ fontes RSS** pré-configuradas (globais + Português Brasil)

## 🛠️ Stack Tecnológica

| Camada | Tecnologias |
|--------|-------------|
| **Backend** | Node.js + TypeScript, Fastify, Prisma ORM, PostgreSQL |
| **Coleta** | RSS Parser, Axios, Cheerio, node-cron |
| **Filtragem** | Keyword matching + scoring ponderado (PT/EN) |
| **Frontend** | React 18 + TypeScript, Vite, Tailwind CSS v4, TanStack Query |
| **Deploy** | Docker, Docker Compose, pronto para nuvem gratuita (Railway, Render, Fly.io) |

## 📦 Estrutura do Projeto

```
news-bot-ia-cyber/
├── backend/
│   ├── src/
│   │   ├── collectors/      # Coletores RSS
│   │   ├── filters/         # Filtro de relevância
│   │   ├── api/             # Rotas REST (articles, sources, stats, cron)
│   │   ├── scheduler/       # Jobs cron (coleta + limpeza)
│   │   ├── database/        # Prisma client
│   │   └── utils/           # Logger, helpers
│   ├── prisma/
│   │   ├── schema.prisma    # Modelos de dados (PostgreSQL)
│   │   └── seed.ts          # 26+ fontes padrão
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/           # Home, Article, Search, Categories, Sources, Stats
│   │   ├── components/      # Layout, ArticleCard
│   │   ├── services/        # API client (axios + TanStack Query)
│   │   └── styles/          # Tailwind v4 + CSS customizado
│   └── package.json
├── docker-compose.yml
└── README.md
```

## ⚡ Início Rápido

### Pré-requisitos
- Docker e Docker Compose instalados
- Node.js 20+ (para desenvolvimento local)

### Com Docker (Recomendado)

```bash
# 1. Clone/entre no diretório
cd C:\Projetos\news-bot-ia-cyber

# 2. Suba os containers
docker-compose up -d --build

# 3. Aguarde o banco iniciar e execute o seed
docker-compose exec backend npm run db:generate
docker-compose exec backend npm run db:push
docker-compose exec backend npm run db:seed

# 4. Acesse:
# Frontend: http://localhost:5173
# Backend API: http://localhost:3002
# Swagger Docs: http://localhost:3002/docs
```

### Desenvolvimento Local

```bash
# Terminal 1 - Backend
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev

# Terminal 2 - Frontend
cd frontend
cp .env.example .env
npm install
npm run dev
```

## 🔧 Configuração

### Variáveis de Ambiente (Backend)

```env
# Database (PostgreSQL para produção)
# Exemplo: DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public"
# Para desenvolvimento local com SQLite, use: DATABASE_URL="file:./dev.db"
DATABASE_URL="file:./dev.db"

# Server
NODE_ENV=development
PORT=3002
FRONTEND_URL=http://localhost:5173

# Cron Secret - usado para proteger endpoint /api/cron/collect
# Gere um token seguro: openssl rand -hex 32
CRON_SECRET="your-secure-cron-secret-here-change-in-production"

# External APIs (opcional - para fontes que precisam de API key)
# OPENAI_API_KEY=
# NEWSAPI_KEY=
# GNEWS_API_KEY=
```

### Variáveis de Ambiente (Frontend)

```env
VITE_API_URL=http://localhost:3002
```

## 📡 API Endpoints

### Artigos
- `GET /api/articles` - Listar com paginação/filtros
- `GET /api/articles/:id` - Obter por ID
- `GET /api/articles/slug/:slug` - Obter por slug
- `POST /api/articles` - Criar manualmente
- `PATCH /api/articles/:id` - Atualizar
- `DELETE /api/articles/:id` - Arquivar
- `GET /api/articles/tags/list` - Tags mais usadas

### Fontes
- `GET /api/sources` - Listar fontes
- `POST /api/sources` - Criar fonte
- `PATCH /api/sources/:id` - Atualizar
- `DELETE /api/sources/:id` - Deletar
- `POST /api/sources/:id/fetch` - Forçar coleta

### Estatísticas
- `GET /api/stats/overview` - Visão geral
- `GET /api/stats/timeline` - Artigos por dia (30 dias)
- `GET /api/stats/sources-performance` - Performance das fontes

### Cron (Protegido por CRON_SECRET)
- `GET /api/cron/collect` - Disparar coleta manual de todas as fontes
- `POST /api/cron/collect` - Disparar coleta manual de todas as fontes

**Autenticação:** Header `Authorization: Bearer <CRON_SECRET>` ou apenas `Authorization: <CRON_SECRET>`

**Resposta:**
```json
{
  "message": "Coleta manual concluída",
  "articlesFound": 150,
  "articlesNew": 23,
  "errors": []
}
```

## 🎯 Como Funciona a Relevância

O sistema calcula um **score de 0-100** baseado em:

1. **Palavras-chave IA** (alto/médio/baixo peso)
2. **Palavras-chave Cybersec** (alto/médio/baixo peso)
3. **Interseção IA+Cyber** (bônus forte: +15 por match)

**Categorização:**
- Score IA > Cybersec × 0.5 → Categoria **IA**
- Score Cybersec > IA × 0.5 → Categoria **CYBERSEC**
- Ambos acima do threshold → **BOTH**
- Tem palavras de interseção → **BOTH** (forçado)

**Status inicial:**
- Score ≥ 40 → `APPROVED` (visível no frontend)
- Score < 40 → `PENDING` (revisão manual)

## 🤖 Agendamento Automático

| Job | Frequência | Ação |
|-----|------------|------|
| Coleta | A cada 30 min | Busca RSS de todas as fontes ativas |
| Limpeza | Diário 03:00 | Arquiva artigos PENDING/REJECTED > 90 dias; deleta logs > 30 dias |

## 📱 Páginas do Frontend

| Rota | Descrição |
|------|-----------|
| `/` | Home com artigo em destaque + recentes + stats |
| `/search` | Busca avançada com filtros |
| `/categories/IA` | Artigos de IA |
| `/categories/CYBERSEC` | Artigos de CiberSegurança |
| `/categories/BOTH` | Interseção IA + Cyber |
| `/sources` | Gerenciamento de fontes (admin) |
| `/stats` | Dashboard de estatísticas |
| `/article/:slug` | Página do artigo completo |

## 🔍 Fontes Pré-configuradas (26 fontes)

### IA - Globais (10)
- The Verge - AI, Ars Technica - AI, VentureBeat - AI, MIT Tech Review - AI
- Hugging Face Blog, OpenAI Blog, Google AI Blog, Anthropic Blog
- TechCrunch - AI, The Register - AI

### IA - Português Brasil (5)
- **Canaltech - IA**, **Tecnoblog - IA**, **Olhar Digital - IA**
- **The Hack - IA**, **Gizmodo Brasil - IA**

### Cybersegurança - Globais (10)
- Krebs on Security, Dark Reading, The Hacker News, SecurityWeek
- BleepingComputer, Schneier on Security, CISA Alerts, NVD
- The Register - Security, ZDNet - Security

### Cybersegurança - Português Brasil (4)
- **CISO Advisor**, **Canaltech - Segurança**, **Tecnoblog - Segurança**, **Olhar Digital - Segurança**

### Híbridas (IA + Cyber) (2)
- Wired - Security, TechCrunch - Security

## 🏗️ Build de Produção

```bash
# Backend
cd backend
npm run build          # Compila TypeScript para dist/
node dist/index.js     # Executa versão de produção

# Frontend
cd frontend
npm run build          # Gera pasta dist/ otimizada (Vite + Tailwind v4)
npm run preview        # Testa build localmente
```

**Artefatos de produção:**
- `backend/dist/` - JavaScript compilado
- `frontend/dist/` - Assets estáticos otimizados (HTML, CSS, JS minificados)

## 🐳 Deploy na Nuvem Gratuita

### Opção 1: Railway (Recomendado - PostgreSQL incluído)

1. **Conecte o repo** no Railway
2. **Adicione PostgreSQL** (Add-on grátis)
3. **Configure variáveis:**
   ```env
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   NODE_ENV=production
   PORT=3002
   FRONTEND_URL=https://seu-frontend.railway.app
   CRON_SECRET=seu-token-seguro-aqui
   ```
4. **Deploy automático** - Railway detecta `Dockerfile` ou usa `npm start`

### Opção 2: Render

1. **Backend:** Web Service → Docker ou Node.js
   - Build: `npm run build`
   - Start: `node dist/index.js`
   - Adicione PostgreSQL (grátis 90 dias)
2. **Frontend:** Static Site
   - Build: `npm run build`
   - Publish: `dist`
   - Redirects: `/* /index.html 200` (SPA)

### Opção 3: Fly.io

```bash
# Backend
fly launch --dockerfile backend/Dockerfile
fly postgres create  # banco grátis
fly secrets set DATABASE_URL=... CRON_SECRET=...

# Frontend
fly launch --dockerfile frontend/Dockerfile
```

### Agendamento de Coleta na Nuvem (sem cron no servidor)

Configure **GitHub Actions**, **GitLab CI** ou **cron-job.org** para chamar o endpoint protegido:

```yaml
# .github/workflows/collect.yml
name: Coleta Agendada
on:
  schedule:
    - cron: '*/30 * * * *'  # a cada 30 min
jobs:
  collect:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -X POST "https://seu-backend.railway.app/api/cron/collect" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```

### Variáveis de Produção Obrigatórias
- `NODE_ENV=production`
- `DATABASE_URL` - PostgreSQL gerenciado (não use SQLite)
- `FRONTEND_URL` - Domínio do frontend (para CORS)
- `CRON_SECRET` - Token seguro (gere com `openssl rand -hex 32`)
- Configure SSL/TLS no reverse proxy (Railway/Render/Fly fazem automaticamente)

## 🧪 Testes

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

## 📝 Licença

MIT License - Livre para uso pessoal e comercial.

---

**Desenvolvido com ❤️ para a comunidade de IA e CiberSegurança**