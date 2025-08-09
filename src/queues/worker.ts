import { Worker } from 'bullmq';
import { redis } from './index.js';
import { db } from '../db/index.js';
import { posts, media } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { MediaJobPayload } from './producer.js';
import { saveToS3 } from '../services/s3.js';
import { faker } from '@faker-js/faker';
import fs from 'fs';
import path from 'path';

const worker = new Worker(
  'media-download',
  async (job) => {
    const payload = job.data as MediaJobPayload;
    const { mediaId, postId, requirementId, platform } = payload;

    console.log(`${mediaId} (Post: ${postId})`);

    try {
      // Simulando o download
      const sampleFiles = ['sample1.jpg', 'sample2.jpg', 'sample3.jpg'];
      const randomSample = faker.helpers.arrayElement(sampleFiles);
      const sourcePath = path.join(process.cwd(), 'src', 'assets', randomSample);
      
      if (!fs.existsSync(sourcePath)) {
        throw new Error(`Arquivo não encontrado: ${sourcePath}`);
      }

      // Simulando o upload no S3
      const filename = `${mediaId}-${randomSample}`;
      const filePath = await saveToS3({
        requirementId,
        filename,
        sourcePath
      });

      // Classificando o arquivo de forma aleatória
      const classifications = ['safe', 'explicit', 'unknown'];
      const classification = faker.helpers.arrayElement(classifications);

      await db
        .update(media)
        .set({
          file_path: filePath,
          classification: classification,
          updated_at: new Date()
        })
        .where(eq(media.id, mediaId));

      // Verificando se todos os arquivos foram processsados
      const postMedia = await db
        .select()
        .from(media)
        .where(eq(media.post_id, postId));

      const allProcessed = postMedia.every(m => m.classification !== null);
      
      if (allProcessed) {
        const hasErrors = postMedia.some(m => m.classification === 'explicit');
        const newStatus = hasErrors ? 'error' : 'processed';

        await db
          .update(posts)
          .set({
            status: newStatus,
            updated_at: new Date()
          })
          .where(eq(posts.id, postId));
      }

      return {
        success: true,
        mediaId,
        postId,
        filePath,
        classification,
        allProcessed
      };

    } catch (error) {
      console.error(`Erro ${mediaId}:`, error);
      
      await db
        .update(posts)
        .set({
          status: 'error',
          updated_at: new Date()
        })
        .where(eq(posts.id, postId));

      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 5, // Processar até 5 jobs simultaneamente
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  }
);

worker.on('completed', (job) => {
  console.log(`Job ${job.id} concluído com sucesso`);
});

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id || 'unknown'} falhou:`, err.message);
});

worker.on('error', (err) => {
  console.error('Erro no worker:', err);
});

worker.on('stalled', (jobId) => {
  console.warn(`Job ${jobId} travado`);
});

console.log('Worker iniciado - aguardando jobs...');

export async function stopWorker() {
  console.log('Parando worker...');
  await worker.close();
  console.log('Worker parado');
}

process.on('SIGINT', async () => {
  console.log('parando worker...');
  await stopWorker();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('parando worker...');
  await stopWorker();
  process.exit(0);
});
