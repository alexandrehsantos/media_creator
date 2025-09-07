import { Injectable, Inject } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import type { Project, ProjectRepository } from '../../infrastructure/database/repositories/prisma-project.repository';

export interface CreateJobDto {
  projectId?: string;
  theme: string;
  keywords?: string[];
  narrationLanguage: string;
  subtitleLanguage: string;
  platformTargets: string[];
  targetDuration?: number;
  persona?: string;
}

export interface JobRepository {
  save(job: Job): Promise<Job>;
  findById(id: string): Promise<Job | null>;
  findByProjectId(projectId: string): Promise<Job[]>;
}

@Injectable()
export class CreateJobUseCase {
  constructor(
    @Inject('JobRepository') private readonly jobRepository: JobRepository,
    @Inject('ProjectRepository') private readonly projectRepository: ProjectRepository
  ) {}

  async execute(dto: CreateJobDto): Promise<Job> {
    // Gera um projectId se não fornecido
    const projectId = dto.projectId || this.generateProjectId();
    
    // Verifica se o projeto existe, cria se não existir
    let project = await this.projectRepository.findById(projectId);
    
    if (!project) {
      project = {
        id: projectId,
        name: `Projeto ${dto.theme}`,
        persona: dto.persona,
        targetDuration: dto.targetDuration || 60,
        languages: [dto.narrationLanguage],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await this.projectRepository.save(project);
    }

    const job = new Job(
      this.generateId(),
      projectId,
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

  private generateProjectId(): string {
    return `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}