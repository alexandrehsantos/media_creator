import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Asset, AssetType } from '../../../domain/entities/asset.entity';

@Injectable()
export class PrismaAssetRepository {
  constructor(private prisma: PrismaService) {}

  async save(asset: Asset): Promise<Asset> {
    const data = {
      id: asset.getId(),
      jobId: asset.getJobId(),
      type: asset.getType(),
      license: asset.getLicense(),
      path: asset.getPath(),
      checksum: asset.getChecksum(),
      createdAt: asset.getCreatedAt(),
    };

    await this.prisma.asset.upsert({
      where: { id: asset.getId() },
      update: data,
      create: data,
    });

    return asset;
  }

  async findByJobIdAndType(jobId: string, type: AssetType): Promise<Asset[]> {
    const assets = await this.prisma.asset.findMany({
      where: { 
        jobId,
        type: type as any
      },
    });

    return assets.map(asset => this.toDomainEntity(asset));
  }

  async findByJobId(jobId: string): Promise<Asset[]> {
    const assets = await this.prisma.asset.findMany({
      where: { jobId },
    });

    return assets.map(asset => this.toDomainEntity(asset));
  }

  async findById(id: string): Promise<Asset | null> {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
    });

    return asset ? this.toDomainEntity(asset) : null;
  }

  private toDomainEntity(prismaAsset: any): Asset {
    return new Asset(
      prismaAsset.id,
      prismaAsset.jobId,
      prismaAsset.type as AssetType,
      prismaAsset.license,
      prismaAsset.path,
      prismaAsset.checksum,
      prismaAsset.createdAt
    );
  }
}