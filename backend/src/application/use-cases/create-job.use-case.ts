import { Injectable, Inject } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';

export interface CreateJobDto {
  projectId: string;
  theme: string;
  keywords: string[];
  narrationLanguage: string;
  subtitleLanguage: string;
  platformTargets: string[];
  targetDuration: number;
  persona?: string;
}

export interface JobRepository {
  save(job: Job): Promise<Job>;
  findById(id: string): Promise<Job | null>;
  findByProjectId(projectId: string): Promise<Job[]>;
}

export interface ProjectRepository {
  findById(id: string): Promise<any>;
}

@Injectable()
export class CreateJobUseCase {
  constructor(
    @Inject('JobRepository') private readonly jobRepository: JobRepository
  ) {}

  async execute(dto: CreateJobDto): Promise<Job> {
    // Para demo, vamos assumir que o projeto existe
    // Em produção, verificaríamos com projectRepository.findById(dto.projectId)

    const job = new Job(
      this.generateId(),
      dto.projectId,
      dto.platformTargets,
      dto.narrationLanguage,
      dto.subtitleLanguage,
      null,
      null,
      new Date(),
      new Date()
    );

    return await this.jobRepository.save(job);
  }

  private generateId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}