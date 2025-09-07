export class Source {
  constructor(
    private readonly id: string,
    private readonly jobId: string,
    private readonly url: string,
    private title: string,
    private author: string | null,
    private license: string | null,
    private excerpt: string,
    private checksum: string,
    private vectors: number[] | null,
    private readonly createdAt: Date
  ) {}

  getId(): string {
    return this.id;
  }

  getJobId(): string {
    return this.jobId;
  }

  getUrl(): string {
    return this.url;
  }

  getTitle(): string {
    return this.title;
  }

  getAuthor(): string | null {
    return this.author;
  }

  getLicense(): string | null {
    return this.license;
  }

  getExcerpt(): string {
    return this.excerpt;
  }

  getChecksum(): string {
    return this.checksum;
  }

  getVectors(): number[] | null {
    return this.vectors;
  }

  isLicenseCompatible(): boolean {
    const compatibleLicenses = [
      'CC0',
      'CC BY',
      'CC BY-SA',
      'public domain',
      'MIT',
      'Apache-2.0'
    ];
    
    if (!this.license) return false;
    
    return compatibleLicenses.some(license => 
      this.license!.toLowerCase().includes(license.toLowerCase())
    );
  }

  updateVectors(vectors: number[]): void {
    this.vectors = vectors;
  }

  updateExcerpt(excerpt: string): void {
    this.excerpt = excerpt;
  }
}