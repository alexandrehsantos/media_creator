import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

export interface Project {
  id: string;
  name: string;
  persona?: string;
  targetDuration: number;
  languages: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectRepository {
  findById(id: string): Promise<Project | null>;
  save(project: Project): Promise<Project>;
}

@Injectable()
export class PrismaProjectRepository implements ProjectRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Project | null> {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    return project ? this.toDomainEntity(project) : null;
  }

  async save(project: Project): Promise<Project> {
    const data = {
      id: project.id,
      name: project.name,
      persona: project.persona,
      targetDuration: project.targetDuration,
      languages: JSON.stringify(project.languages),
    };

    const saved = await this.prisma.project.upsert({
      where: { id: project.id },
      update: data,
      create: data,
    });

    return this.toDomainEntity(saved);
  }

  private toDomainEntity(prismaProject: any): Project {
    return {
      id: prismaProject.id,
      name: prismaProject.name,
      persona: prismaProject.persona,
      targetDuration: prismaProject.targetDuration,
      languages: JSON.parse(prismaProject.languages || '[]'),
      createdAt: prismaProject.createdAt,
      updatedAt: prismaProject.updatedAt,
    };
  }
}