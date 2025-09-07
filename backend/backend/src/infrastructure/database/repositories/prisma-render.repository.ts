import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Render } from '../../../domain/entities/render.entity';

@Injectable()
export class PrismaRenderRepository {
  constructor(private prisma: PrismaService) {}

  async save(render: Render): Promise<Render> {
    const data = {
      id: render.getId(),
      jobId: render.getJobId(),
      quality: render.getQuality(),
      path: render.getPath(),
      duration: render.getDuration(),
      resolution: render.getResolution(),
      fps: render.getFps(),
      createdAt: render.getCreatedAt(),
    };

    await this.prisma.render.upsert({
      where: { id: render.getId() },
      update: data,
      create: data,
    });

    return render;
  }

  async findByJobId(jobId: string): Promise<Render[]> {
    const renders = await this.prisma.render.findMany({
      where: { jobId },
      orderBy: { createdAt: 'desc' },
    });

    return renders.map(render => this.toDomainEntity(render));
  }

  async findById(id: string): Promise<Render | null> {
    const render = await this.prisma.render.findUnique({
      where: { id },
    });

    return render ? this.toDomainEntity(render) : null;
  }

  async findLatestByJobId(jobId: string): Promise<Render | null> {
    const render = await this.prisma.render.findFirst({
      where: { jobId },
      orderBy: { createdAt: 'desc' },
    });

    return render ? this.toDomainEntity(render) : null;
  }

  private toDomainEntity(prismaRender: any): Render {
    return new Render(
      prismaRender.id,
      prismaRender.jobId,
      prismaRender.quality,
      prismaRender.path,
      prismaRender.duration,
      prismaRender.resolution,
      prismaRender.fps,
      prismaRender.createdAt
    );
  }
}