import { Queue } from 'bullmq';
import { redis } from './index.js';


export interface MediaJobPayload {
  mediaId: string;
  postId: string;
  requirementId: string;
  platform: string;
}

const mediaQueue = new Queue('media-download', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export async function enqueueMedia(payload: MediaJobPayload) {
  try {
    const job = await mediaQueue.add('process', payload, {
      jobId: `media-${payload.mediaId}`,
      priority: 1,
    });

    console.log(`${payload.mediaId} (Job ID: ${job.id})`);
    return job;
  } catch (error) {
    console.error('Erro para enqueue media:', error);
    throw error;
  }
}

export async function getQueueStats() {
  try {
    const waiting = await mediaQueue.getWaiting();
    const active = await mediaQueue.getActive();
    const completed = await mediaQueue.getCompleted();
    const failed = await mediaQueue.getFailed();

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
    };
  } catch (error) {
    console.error('Erro getQueueStats:', error);
    return null;
  }
}

export async function clearQueue() {
  try {
    await mediaQueue.obliterate();
  } catch (error) {
    console.error('Erro clearQueue:', error);
  }
}
