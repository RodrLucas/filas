### README Gerado com ajuda de IA

# 🚀 Filas MVP - Sistema de Processamento de Mídias

Sistema MVP que simula coleta de posts de redes sociais e processa mídias em fila usando **Bun + Elysia + Drizzle ORM + BullMQ**.

## 🏗️ Arquitetura

- **Runtime**: Bun
- **Framework**: Elysia
- **ORM**: Drizzle + Postgres
- **Filas**: BullMQ + Redis
- **S3**: Simulado localmente em `./s3/`

## 📋 Pré-requisitos

- [Bun](https://bun.sh/) (versão 1.0+)
- [Docker](https://www.docker.com/) (para Postgres + Redis)
- [Git](https://git-scm.com/)

## 🚀 Setup Rápido

### 1. Clone e instale dependências
```bash
git clone <repository-url>
cd filas
bun install
```

### 2. Inicie os serviços
```bash
# Inicia Postgres + Redis
docker compose up -d

# Aplica schema no banco
./scripts/apply-migration.sh

# Popula dados iniciais
bun run seed
```

### 3. Inicie a aplicação
```bash
# Terminal 1: Servidor
bun run dev

# Terminal 2: Worker
bun run worker
```

### 4. Teste o sistema
```bash
# Dispara scraping
bun run scrape

# Lista posts
curl http://localhost:3000/posts
```

## 📁 Estrutura do Projeto

```
/filas
├── src/
│   ├── server.ts              # Servidor Elysia
│   ├── db/
│   │   ├── index.ts           # Conexão Postgres
│   │   ├── schema.ts          # Schema das tabelas
│   │   └── seed.ts            # Dados iniciais
│   ├── queues/
│   │   ├── index.ts           # Conexão Redis
│   │   ├── producer.ts        # Enfileiramento
│   │   └── worker.ts          # Processamento
│   ├── services/
│   │   ├── scraper.ts         # Simulação de scraping
│   │   └── s3.ts              # S3 simulado
│   └── assets/                # Arquivos de exemplo
├── s3/                        # Bucket simulado
├── scripts/
│   ├── setup.sh               # Setup automático
│   └── apply-migration.sh     # Aplica schema
└── docker-compose.yml         # Postgres + Redis
```

## 🗄️ Schema do Banco

### Tabelas
- **`campaigns`**: Campanhas de monitoramento
- **`requirements`**: Requisitos por plataforma (Instagram/TikTok)
- **`posts`**: Posts coletados com status (pending/processed/error)
- **`media`**: Mídias dos posts com classificação (safe/explicit/unknown)

### Relacionamentos
```
campaigns (1) → (N) requirements (1) → (N) posts (1) → (N) media
```

## 🔄 Fluxo do Sistema

1. **Scraping** (`POST /scrape`)
   - Busca requirements ativos
   - Gera 3-5 posts por requirement
   - Cria 1-3 mídias por post
   - Enfileira mídias para processamento

2. **Worker** (processa filas)
   - Simula download de mídia
   - Salva no S3 simulado
   - Classifica aleatoriamente
   - Atualiza banco de dados
   - Marca post como processed/error

3. **API** (`GET /posts`)
   - Lista posts hierarquicamente
   - Calcula estatísticas (total/approved)
   - Suporta filtros e paginação

## 📡 Endpoints

### `GET /`
Informações da API
```json
{
  "message": "🚀 API de Filas MVP",
  "version": "1.0.0",
  "endpoints": { ... }
}
```

### `POST /scrape`
Dispara o scraping
```bash
curl -X POST http://localhost:3000/scrape
```

### `GET /posts`
Lista posts com filtros
```bash
# Todos os posts
curl http://localhost:3000/posts

# Com filtros
curl "http://localhost:3000/posts?status=processed&limit=10"
```

### `GET /campaigns`
Lista campanhas
```bash
curl http://localhost:3000/campaigns
```

### `GET /requirements`
Lista requirements
```bash
curl http://localhost:3000/requirements
```

## 🛠️ Scripts Disponíveis

```bash
# Desenvolvimento
bun run dev          # Servidor em modo watch
bun run worker       # Worker de processamento

# Dados
bun run seed         # Popula banco com dados iniciais
bun run scrape       # Dispara scraping via curl

# Banco
bun run db:generate  # Gera migrations
bun run db:push      # Aplica schema
```

## 🐳 Docker

### Serviços
- **Postgres**: `localhost:5432`
- **Redis**: `localhost:6379`

### Comandos
```bash
# Iniciar serviços
docker compose up -d

# Parar serviços
docker compose down

# Ver logs
docker compose logs -f
```

## 📊 Monitoramento

### Logs do Worker
```
🔄 Processando mídia: media-id
  💾 Arquivo salvo: ./s3/requirement-id/media-id-sample.jpg
  🏷️ Classificação: safe
  ✅ Mídia atualizada no banco
  📝 Post post-id marcado como: processed
```

### Estatísticas
```json
{
  "pagination": {
    "total": 9,
    "approved": 2,
    "limit": 50,
    "offset": 0
  }
}
```

## ✅ Checklist de Aceitação

- [x] `bun install` instala dependências
- [x] `bun run seed` popula DB com campanha e requirements
- [x] `bun run dev` sobe server Elysia em :3000
- [x] `bun run worker` roda worker e consome jobs
- [x] `POST /scrape` gera posts + filas
- [x] Worker processa mídias e salva no S3
- [x] `GET /posts` mostra posts com `medias.file_path`
- [x] `total` e `approved` calculados no GET /posts
- [x] Scripts para rodar Redis/Postgres via docker-compose
- [x] Código comentado e limpo

## 🧪 Testes

### Teste Completo
```bash
# 1. Setup
./scripts/setup.sh

# 2. Iniciar aplicação
bun run dev &
bun run worker &

# 3. Disparar scraping
bun run scrape

# 4. Verificar resultados
curl http://localhost:3000/posts | jq '.data.pagination'
```

### Verificar S3
```bash
# Listar arquivos processados
ls -la s3/*/

# Verificar estatísticas
find s3/ -type f | wc -l
```

## 🔧 Configuração

### Variáveis de Ambiente
```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/filas_mvp
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Configurações do Worker
- **Concurrency**: 5 jobs simultâneos
- **Retry**: 3 tentativas com backoff exponencial
- **Cleanup**: Remove 100 jobs completados, 50 falhados

## 🚨 Troubleshooting

### Worker não processa
```bash
# Verificar Redis
docker compose logs redis

# Verificar conexão
bun run src/queues/index.ts
```

### Banco não conecta
```bash
# Verificar Postgres
docker compose logs postgres

# Aplicar schema novamente
./scripts/apply-migration.sh
```

### Servidor não inicia
```bash
# Verificar dependências
bun install

# Verificar portas
lsof -i :3000
```

## 📄 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.
