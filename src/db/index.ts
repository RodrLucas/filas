import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

const connectionString = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/filas_mvp';

const client = postgres(connectionString, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });

export const closeConnection = async () => {
  await client.end();
};

export const checkConnection = async () => {
  try {
    await client`SELECT 1`;
    console.log('Conexão com Postgres feita com sucesso');
    return true;
  } catch (error) {
    console.error('Erro ao conectar com Postgres:', error);
    return false;
  }
};
