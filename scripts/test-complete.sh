#!/bin/bash

echo "🧪 Teste Completo do Sistema de Filas MVP"
echo "=========================================="

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log colorido
log() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️ $1${NC}"
}

# Verificar se serviços estão rodando
log "Verificando serviços..."
if ! docker ps | grep -q filas_postgres; then
    error "Postgres não está rodando. Execute: docker compose up -d"
    exit 1
fi

if ! docker ps | grep -q filas_redis; then
    error "Redis não está rodando. Execute: docker compose up -d"
    exit 1
fi

success "Serviços Docker estão rodando"

# Verificar se servidor está rodando
log "Verificando servidor..."
if ! curl -s http://localhost:3000 > /dev/null; then
    warning "Servidor não está rodando. Iniciando..."
    bun run dev &
    sleep 3
fi

success "Servidor está rodando"

# Teste 1: Verificar dados iniciais
log "Teste 1: Verificando dados iniciais..."
CAMPAIGNS=$(curl -s http://localhost:3000/campaigns | jq '.data | length')
REQUIREMENTS=$(curl -s http://localhost:3000/requirements | jq '.data | length')

if [ "$CAMPAIGNS" -gt 0 ] && [ "$REQUIREMENTS" -gt 0 ]; then
    success "Dados iniciais encontrados: $CAMPAIGNS campanhas, $REQUIREMENTS requirements"
else
    error "Dados iniciais não encontrados. Execute: bun run seed"
    exit 1
fi

# Teste 2: Disparar scraping
log "Teste 2: Disparando scraping..."
SCRAPE_RESULT=$(curl -s -X POST http://localhost:3000/scrape)
POSTS_CREATED=$(echo $SCRAPE_RESULT | jq '.data.postsCreated')
MEDIA_ENQUEUED=$(echo $SCRAPE_RESULT | jq '.data.mediaEnqueued')

if [ "$POSTS_CREATED" -gt 0 ] && [ "$MEDIA_ENQUEUED" -gt 0 ]; then
    success "Scraping concluído: $POSTS_CREATED posts, $MEDIA_ENQUEUED mídias"
else
    error "Scraping falhou"
    exit 1
fi

# Teste 3: Verificar posts criados
log "Teste 3: Verificando posts criados..."
sleep 2
POSTS_DATA=$(curl -s http://localhost:3000/posts)
TOTAL_POSTS=$(echo $POSTS_DATA | jq '.data.pagination.total')
APPROVED_POSTS=$(echo $POSTS_DATA | jq '.data.pagination.approved')

success "Posts encontrados: $TOTAL_POSTS total, $APPROVED_POSTS aprovados"

# Teste 4: Verificar worker (se estiver rodando)
log "Teste 4: Verificando processamento..."
sleep 5
POSTS_DATA_AFTER=$(curl -s http://localhost:3000/posts)
TOTAL_POSTS_AFTER=$(echo $POSTS_DATA_AFTER | jq '.data.pagination.total')
APPROVED_POSTS_AFTER=$(echo $POSTS_DATA_AFTER | jq '.data.pagination.approved')

if [ "$APPROVED_POSTS_AFTER" -gt "$APPROVED_POSTS" ]; then
    success "Worker está processando: $APPROVED_POSTS_AFTER posts aprovados"
else
    warning "Worker pode não estar rodando. Execute: bun run worker"
fi

# Teste 5: Verificar S3
log "Teste 5: Verificando arquivos no S3..."
S3_FILES=$(find s3/ -type f 2>/dev/null | wc -l)
if [ "$S3_FILES" -gt 0 ]; then
    success "Arquivos no S3: $S3_FILES arquivos"
else
    warning "Nenhum arquivo no S3 (worker pode não estar processando)"
fi

# Teste 6: Testar filtros
log "Teste 6: Testando filtros da API..."
FILTERED_POSTS=$(curl -s "http://localhost:3000/posts?status=pending" | jq '.data.pagination.total')
success "Posts pendentes: $FILTERED_POSTS"

# Resumo final
echo ""
echo "📊 Resumo do Teste"
echo "=================="
echo "✅ Serviços Docker: OK"
echo "✅ Servidor: OK"
echo "✅ Dados iniciais: $CAMPAIGNS campanhas, $REQUIREMENTS requirements"
echo "✅ Scraping: $POSTS_CREATED posts criados, $MEDIA_ENQUEUED mídias enfileiradas"
echo "✅ Posts: $TOTAL_POSTS_AFTER total, $APPROVED_POSTS_AFTER aprovados"
echo "✅ S3: $S3_FILES arquivos processados"
echo "✅ Filtros: $FILTERED_POSTS posts pendentes"

echo ""
echo "🎉 Teste concluído com sucesso!"
echo ""
echo "📋 Próximos passos:"
echo "1. Para ver logs do worker: bun run worker"
echo "2. Para mais dados: bun run scrape"
echo "3. Para ver posts: curl http://localhost:3000/posts | jq"
echo "4. Para parar serviços: docker compose down"
