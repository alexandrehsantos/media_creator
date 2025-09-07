export class Render {
  constructor(
    private readonly id: string,
    private readonly jobId: string,
    private readonly quality: string,
    private readonly path: string,
    private readonly duration: number,
    private readonly resolution: string,
    private readonly fps: number,
    private readonly createdAt: Date
  ) {}

  getId(): string {
    return this.id;
  }

  getJobId(): string {
    return this.jobId;
  }

  getQuality(): string {
    return this.quality;
  }

  getPath(): string {
    return this.path;
  }

  getDuration(): number {
    return this.duration;
  }

  getResolution(): string {
    return this.resolution;
  }

  getFps(): number {
    return this.fps;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  isHighQuality(): boolean {
    return this.quality === 'final' || this.quality === 'high';
  }

  getFileSizeEstimate(): number {
    // Estimate file size based on duration and quality
    const baseSize = this.duration * 1000; // 1KB per second base
    const qualityMultiplier = this.isHighQuality() ? 10 : 3;
    return Math.round(baseSize * qualityMultiplier);
  }

  validatePath(): boolean {
    return this.path.includes(this.jobId) && (this.path.endsWith('.mp4') || this.path.endsWith('.mov'));
  }
}