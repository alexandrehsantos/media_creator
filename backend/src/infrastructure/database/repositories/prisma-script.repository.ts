import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Script } from '../../../domain/entities/script.entity';

export interface ScriptRepository {
  save(script: Script): Promise<Script>;
  findByJobId(jobId: string): Promise<Script | null>;
}

@Injectable()
export class PrismaScriptRepository implements ScriptRepository {
  constructor(private prisma: PrismaService) {}

  async save(script: Script): Promise<Script> {
    const data = {
      id: script.getId(),
      jobId: script.getJobId(),
      language: script.getLanguage(),
      bodyMd: script.getBodyMd(),
      outline: script.getOutline(),
      citations: script.getCitations(),
    };

    const saved = await this.prisma.script.upsert({
      where: { id: script.getId() },
      update: data,
      create: data,
    });

    return this.toDomainEntity(saved);
  }

  async findByJobId(jobId: string): Promise<Script | null> {
    const script = await this.prisma.script.findFirst({
      where: { jobId },
    });

    return script ? this.toDomainEntity(script) : null;
  }

  private toDomainEntity(prismaScript: any): Script {
    return new Script(
      prismaScript.id,
      prismaScript.jobId,
      prismaScript.language,
      prismaScript.bodyMd,
      JSON.parse(prismaScript.outline || '[]'),
      JSON.parse(prismaScript.citations || '[]'),
      prismaScript.createdAt,
      prismaScript.updatedAt
    );
  }
}