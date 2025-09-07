export enum AssetType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO'
}

export class Asset {
  constructor(
    private readonly id: string,
    private readonly jobId: string,
    private readonly type: AssetType,
    private readonly license: string,
    private readonly path: string,
    private readonly checksum: string,
    private readonly createdAt: Date
  ) {}

  getId(): string {
    return this.id;
  }

  getJobId(): string {
    return this.jobId;
  }

  getType(): AssetType {
    return this.type;
  }

  getLicense(): string {
    return this.license;
  }

  getPath(): string {
    return this.path;
  }

  getChecksum(): string {
    return this.checksum;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  isLicenseCompatible(): boolean {
    const compatibleLicenses = ['CC0', 'CC BY', 'Public Domain', 'MIT'];
    return compatibleLicenses.includes(this.license);
  }

  validateIntegrity(currentChecksum: string): boolean {
    return this.checksum === currentChecksum;
  }
}