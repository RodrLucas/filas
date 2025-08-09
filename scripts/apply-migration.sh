#!/bin/bash

echo "🗄️ Aplicando migration no banco de dados..."

# Verificar se o container está rodando
if ! docker ps | grep -q filas_postgres; then
    echo "❌ Container do Postgres não está rodando. Execute: docker compose up -d"
    exit 1
fi

# Aplicar migration
docker exec -i filas_postgres psql -U postgres -d filas_mvp < src/db/migrations/001_initial_schema.sql

if [ $? -eq 0 ]; then
    echo "✅ Migration aplicada com sucesso!"
else
    echo "❌ Erro ao aplicar migration"
    exit 1
fi
