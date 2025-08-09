import Redis from 'ioredis';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: null, // PRECISA SER NULL
  lazyConnect: true,
};

export const redis = new Redis(redisConfig);

export async function checkRedisConnection() {
  try {
    await redis.ping();
    console.log('Redis rodando');
    return true;
  } catch (error) {
    console.error('Erro', error);
    return false;
  }
}

export async function closeRedisConnection() {
  try {
    await redis.quit();
    console.log('Fechando conexão com o redis');
  } catch (error) {
    console.error('erro', error);
  }
}

redis.on('connect', () => {
  console.log('Conectado ao Redis');
});

redis.on('error', (error) => {
  console.error('Erro', error);
});

redis.on('close', () => {
  console.log('fechando a conexão com o Redis');
});
