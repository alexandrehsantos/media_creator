import { Source } from '../../domain/entities/source.entity';
import { Job, JobStatus } from '../../domain/entities/job.entity';

export interface WebSearchAdapter {
  search(query: string, options?: SearchOptions): Promise<SearchResult[]>;
}

export interface SearchOptions {
  maxResults?: number;
  language?: string;
  licenseFilter?: string[];
}

export interface SearchResult {
  url: string;
  title: string;
  snippet: string;
  author?: string;
  license?: string;
  publishedDate?: Date;
}

export interface SourceRepository {
  save(source: Source): Promise<Source>;
  findByJobId(jobId: string): Promise<Source[]>;
  findByUrl(url: string): Promise<Source | null>;
}

import { Injectable, Inject } from '@nestjs/common';

@Injectable()
export class ResearchSourcesUseCase {
  constructor(
    @Inject('SourceRepository') private readonly sourceRepository: SourceRepository,
    @Inject('JobRepository') private readonly jobRepository: JobRepository,
    @Inject('WebSearchAdapter') private readonly webSearchAdapter: WebSearchAdapter
  ) {}

  async execute(jobId: string, query: string, keywords: string[]): Promise<Source[]> {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    if (job.getStatus() !== JobStatus.PENDING && job.getStatus() !== JobStatus.RESEARCHING) {
      throw new Error('Job is not in a valid state for research');
    }

    job.start();
    await this.jobRepository.save(job);

    const searchQuery = `${query} ${keywords.join(' ')}`;
    const searchResults = await this.webSearchAdapter.search(searchQuery, {
      maxResults: 20,
      language: job.getNarrationLanguage()
    });

    const sources: Source[] = [];
    for (const result of searchResults) {
      const existingSource = await this.sourceRepository.findByUrl(result.url);
      if (existingSource) {
        continue;
      }

      const source = new Source(
        this.generateId(),
        jobId,
        result.url,
        result.title,
        result.author || null,
        result.license || null,
        result.snippet,
        this.calculateChecksum(result),
        null,
        new Date()
      );

      const savedSource = await this.sourceRepository.save(source);
      sources.push(savedSource);
    }

    return sources;
  }

  private generateId(): string {
    return `source_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private calculateChecksum(result: SearchResult): string {
    const content = `${result.url}${result.title}${result.snippet}`;
    return Buffer.from(content).toString('base64').substring(0, 32);
  }
}