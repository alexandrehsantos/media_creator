import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Job, JobStatus } from '../../../domain/entities/job.entity';
import { JobRepository } from '../../../application/use-cases/create-job.use-case';

@Injectable()
export class PrismaJobRepository implements JobRepository {
  constructor(private prisma: PrismaService) {}

  async save(job: Job): Promise<Job> {
    const data = {
      id: job.getId(),
      projectId: job.getProjectId(),
      status: job.getStatus(),
      steps: JSON.stringify(job.getSteps()),
      platformTargets: JSON.stringify(job.getPlatformTargets()),
      narrationLanguage: job.getNarrationLanguage(),
      subtitleLanguage: job.getSubtitleLanguage(),
      startedAt: job.getStartedAt(),
      finishedAt: job.getFinishedAt(),
    };

    const saved = await this.prisma.job.upsert({
      where: { id: job.getId() },
      update: data,
      create: data,
    });

    return this.toDomainEntity(saved);
  }

  async findById(id: string): Promise<Job | null> {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        sources: true,
        scripts: true,
        assets: true,
        subtitles: true,
        renders: true,
        publications: true,
      },
    });

    return job ? this.toDomainEntity(job) : null;
  }

  async findByProjectId(projectId: string): Promise<Job[]> {
    const jobs = await this.prisma.job.findMany({
      where: { projectId },
      include: {
        sources: true,
        scripts: true,
        assets: true,
        subtitles: true,
        renders: true,
        publications: true,
      },
    });

    return jobs.map(job => this.toDomainEntity(job));
  }

  async findAll(): Promise<Job[]> {
    const jobs = await this.prisma.job.findMany({
      include: {
        sources: true,
        scripts: true,
        assets: true,
        subtitles: true,
        renders: true,
        publications: true,
      },
    });

    return jobs.map(job => this.toDomainEntity(job));
  }

  private toDomainEntity(prismaJob: any): Job {
    const savedSteps = prismaJob.steps ? JSON.parse(prismaJob.steps) : null;
    const savedStatus = prismaJob.status;
    
    const job = new Job(
      prismaJob.id,
      prismaJob.projectId,
      JSON.parse(prismaJob.platformTargets || '[]'),
      prismaJob.narrationLanguage,
      prismaJob.subtitleLanguage,
      prismaJob.startedAt,
      prismaJob.finishedAt,
      prismaJob.createdAt,
      prismaJob.updatedAt,
      savedSteps,
      savedStatus
    );
    
    return job;
  }
}