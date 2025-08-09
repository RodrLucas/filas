#!/bin/bash

echo "🚀 Setup do ambiente de desenvolvimento"
echo "======================================"

# Verificar se Docker está instalado
if ! command -v docker &> /dev/null; then
    echo "❌ Docker não está instalado. Instale o Docker Desktop primeiro."
    exit 1
fi

# Verificar se Bun está instalado
if ! command -v bun &> /dev/null; then
    echo "❌ Bun não está instalado. Execute: curl -fsSL https://bun.sh/install | bash"
    exit 1
fi

echo "✅ Bun e Docker encontrados"

# Iniciar serviços
echo "🐳 Iniciando Postgres e Redis..."
docker compose up -d

# Aguardar serviços ficarem prontos
echo "⏳ Aguardando serviços ficarem prontos..."
sleep 10

# Instalar dependências
echo "📦 Instalando dependências..."
bun install

# Aplicar schema no banco
echo "🗄️ Aplicando schema no banco..."
./scripts/apply-migration.sh

# Rodar seed
echo "🌱 Populando banco com dados iniciais..."
bun run seed

echo ""
echo "🎉 Setup concluído!"
echo ""
echo "📋 Próximos passos:"
echo "1. Inicie o servidor: bun run dev"
echo "2. Em outro terminal, inicie o worker: bun run worker"
echo "3. Dispare o scraping: bun run scrape"
echo "4. Teste: curl http://localhost:3000/posts"
echo ""
echo "🛑 Para parar os serviços: docker compose down"
