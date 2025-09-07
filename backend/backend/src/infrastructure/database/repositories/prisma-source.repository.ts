import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Source } from '../../../domain/entities/source.entity';
import { SourceRepository } from '../../../application/use-cases/research-sources.use-case';
import { Prisma } from '@prisma/client';

@Injectable()
export class PrismaSourceRepository implements SourceRepository {
  constructor(private prisma: PrismaService) {}

  async save(source: Source): Promise<Source> {
    const data = {
      id: source.getId(),
      jobId: source.getJobId(),
      url: source.getUrl(),
      title: source.getTitle(),
      author: source.getAuthor(),
      license: source.getLicense(),
      excerpt: source.getExcerpt(),
      checksum: source.getChecksum(),
      vectors: source.getVectors() ? JSON.stringify(source.getVectors()) : Prisma.JsonNull,
    };

    const saved = await this.prisma.source.upsert({
      where: { id: source.getId() },
      update: data,
      create: data,
    });

    return this.toDomainEntity(saved);
  }

  async findByJobId(jobId: string): Promise<Source[]> {
    const sources = await this.prisma.source.findMany({
      where: { jobId },
    });

    return sources.map(source => this.toDomainEntity(source));
  }

  async findByUrl(url: string): Promise<Source | null> {
    const source = await this.prisma.source.findFirst({
      where: { url },
    });

    return source ? this.toDomainEntity(source) : null;
  }

  private toDomainEntity(prismaSource: any): Source {
    return new Source(
      prismaSource.id,
      prismaSource.jobId,
      prismaSource.url,
      prismaSource.title,
      prismaSource.author,
      prismaSource.license,
      prismaSource.excerpt,
      prismaSource.checksum,
      prismaSource.vectors ? JSON.parse(prismaSource.vectors) : null,
      prismaSource.createdAt
    );
  }
}