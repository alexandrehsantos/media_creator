export interface ScriptSection {
  title: string;
  content: string;
  duration: number;
  order: number;
}

export interface Citation {
  text: string;
  sourceId: string;
  url: string;
  author?: string;
}

export class Script {
  constructor(
    private readonly id: string,
    private readonly jobId: string,
    private language: string,
    private bodyMd: string,
    private outline: ScriptSection[],
    private citations: Citation[],
    private readonly createdAt: Date,
    private updatedAt: Date
  ) {}

  getId(): string {
    return this.id;
  }

  getJobId(): string {
    return this.jobId;
  }

  getLanguage(): string {
    return this.language;
  }

  getBodyMd(): string {
    return this.bodyMd;
  }

  getOutline(): ScriptSection[] {
    return [...this.outline];
  }

  getCitations(): Citation[] {
    return [...this.citations];
  }

  getTotalDuration(): number {
    return this.outline.reduce((total, section) => total + section.duration, 0);
  }

  updateContent(bodyMd: string, outline: ScriptSection[]): void {
    this.bodyMd = bodyMd;
    this.outline = outline;
    this.updatedAt = new Date();
  }

  addCitation(citation: Citation): void {
    this.citations.push(citation);
    this.updatedAt = new Date();
  }

  removeCitation(sourceId: string): void {
    this.citations = this.citations.filter(c => c.sourceId !== sourceId);
    this.updatedAt = new Date();
  }

  reorderSections(newOrder: number[]): void {
    const reorderedOutline: ScriptSection[] = [];
    newOrder.forEach((originalIndex, newIndex) => {
      if (this.outline[originalIndex]) {
        reorderedOutline[newIndex] = {
          ...this.outline[originalIndex],
          order: newIndex
        };
      }
    });
    this.outline = reorderedOutline;
    this.updatedAt = new Date();
  }

  validateCompleteness(): boolean {
    return (
      this.bodyMd.length > 0 &&
      this.outline.length > 0 &&
      this.citations.length > 0
    );
  }
}