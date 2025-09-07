import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Job as BullJob } from 'bullmq';
import Redis from 'ioredis';

export interface QueueJob {
  id: string;
  type: 'research' | 'script' | 'narration' | 'render' | 'publish';
  data: any;
  priority?: number;
}

@Injectable()
export class JobQueueService implements OnModuleInit {
  private queues: Map<string, Queue> = new Map();
  private workers: Map<string, Worker> = new Map();
  private connection: Redis;

  constructor(private readonly configService: ConfigService) {
    const redisUrl = this.configService.get<string>('REDIS_URL', 'redis://localhost:6379');
    this.connection = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  }

  async onModuleInit() {
    await this.initializeQueues();
    await this.initializeWorkers();
  }

  private async initializeQueues() {
    const queueNames = ['research', 'script', 'narration', 'render', 'publish'];
    
    for (const name of queueNames) {
      const queue = new Queue(name, {
        connection: this.connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: {
            age: 24 * 3600,
            count: 100,
          },
          removeOnFail: {
            age: 7 * 24 * 3600,
          },
        },
      });
      
      this.queues.set(name, queue);
    }
  }

  private async initializeWorkers() {
    this.workers.set('research', new Worker(
      'research',
      async (job: BullJob) => {
        console.log(`Processing research job ${job.id}`);
        return await this.processResearchJob(job.data);
      },
      {
        connection: this.connection,
        concurrency: 5,
      }
    ));

    this.workers.set('script', new Worker(
      'script',
      async (job: BullJob) => {
        console.log(`Processing script job ${job.id}`);
        return await this.processScriptJob(job.data);
      },
      {
        connection: this.connection,
        concurrency: 3,
      }
    ));

    this.workers.set('narration', new Worker(
      'narration',
      async (job: BullJob) => {
        console.log(`Processing narration job ${job.id}`);
        return await this.processNarrationJob(job.data);
      },
      {
        connection: this.connection,
        concurrency: 2,
      }
    ));

    this.workers.set('render', new Worker(
      'render',
      async (job: BullJob) => {
        console.log(`Processing render job ${job.id}`);
        return await this.processRenderJob(job.data);
      },
      {
        connection: this.connection,
        concurrency: 1,
      }
    ));

    this.workers.set('publish', new Worker(
      'publish',
      async (job: BullJob) => {
        console.log(`Processing publish job ${job.id}`);
        return await this.processPublishJob(job.data);
      },
      {
        connection: this.connection,
        concurrency: 3,
      }
    ));

    this.setupWorkerEventHandlers();
  }

  private setupWorkerEventHandlers() {
    this.workers.forEach((worker, name) => {
      worker.on('completed', (job) => {
        console.log(`Job ${job.id} in queue ${name} completed`);
      });

      worker.on('failed', (job, err) => {
        console.error(`Job ${job?.id} in queue ${name} failed:`, err);
      });

      worker.on('error', (err) => {
        console.error(`Worker ${name} error:`, err);
      });
    });
  }

  async addJob(queueJob: QueueJob): Promise<string> {
    const queue = this.queues.get(queueJob.type);
    if (!queue) {
      throw new Error(`Queue ${queueJob.type} not found`);
    }

    const job = await queue.add(queueJob.type, queueJob.data, {
      priority: queueJob.priority,
      jobId: queueJob.id,
    });

    return job.id || '';
  }

  async getJobStatus(type: string, jobId: string): Promise<string> {
    const queue = this.queues.get(type);
    if (!queue) {
      throw new Error(`Queue ${type} not found`);
    }

    const job = await queue.getJob(jobId);
    if (!job) {
      return 'not_found';
    }

    const state = await job.getState();
    return state;
  }

  async removeJob(type: string, jobId: string): Promise<void> {
    const queue = this.queues.get(type);
    if (!queue) {
      throw new Error(`Queue ${type} not found`);
    }

    const job = await queue.getJob(jobId);
    if (job) {
      await job.remove();
    }
  }

  async retryJob(type: string, jobId: string): Promise<void> {
    const queue = this.queues.get(type);
    if (!queue) {
      throw new Error(`Queue ${type} not found`);
    }

    const job = await queue.getJob(jobId);
    if (job) {
      await job.retry();
    }
  }

  private async processResearchJob(data: any): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { status: 'completed', sources: [] };
  }

  private async processScriptJob(data: any): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { status: 'completed', script: {} };
  }

  private async processNarrationJob(data: any): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { status: 'completed', audio: {} };
  }

  private async processRenderJob(data: any): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { status: 'completed', video: {} };
  }

  private async processPublishJob(data: any): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { status: 'completed', url: '' };
  }

  async onModuleDestroy() {
    await Promise.all([
      ...Array.from(this.queues.values()).map(q => q.close()),
      ...Array.from(this.workers.values()).map(w => w.close()),
    ]);
    this.connection.disconnect();
  }
}