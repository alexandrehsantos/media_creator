import { Script, ScriptSection, Citation } from '../../domain/entities/script.entity';
import { Source } from '../../domain/entities/source.entity';

export interface LLMAdapter {
  generateScript(prompt: string, sources: Source[]): Promise<GeneratedScript>;
}

export interface GeneratedScript {
  content: string;
  sections: ScriptSection[];
  citations: Citation[];
}

export interface ScriptRepository {
  save(script: Script): Promise<Script>;
  findByJobId(jobId: string): Promise<Script | null>;
}

import { Injectable, Inject } from '@nestjs/common';

@Injectable()
export class GenerateScriptUseCase {
  constructor(
    @Inject('ScriptRepository') private readonly scriptRepository: ScriptRepository,
    @Inject('SourceRepository') private readonly sourceRepository: SourceRepository,
    @Inject('JobRepository') private readonly jobRepository: JobRepository,
    @Inject('LLMAdapter') private readonly llmAdapter: LLMAdapter
  ) {}

  async execute(jobId: string, persona?: string, style?: string): Promise<Script> {
    const job = await this.jobRepository.findById(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    const sources = await this.sourceRepository.findByJobId(jobId);
    if (sources.length === 0) {
      throw new Error('No sources found for job');
    }

    const compatibleSources = sources.filter(s => s.isLicenseCompatible());
    if (compatibleSources.length === 0) {
      throw new Error('No compatible licensed sources found');
    }

    const prompt = this.buildPrompt(persona, style, job.getNarrationLanguage());
    const generatedScript = await this.llmAdapter.generateScript(prompt, compatibleSources);

    const script = new Script(
      this.generateId(),
      jobId,
      job.getNarrationLanguage(),
      generatedScript.content,
      generatedScript.sections,
      generatedScript.citations,
      new Date(),
      new Date()
    );

    if (!script.validateCompleteness()) {
      throw new Error('Generated script is incomplete');
    }

    const savedScript = await this.scriptRepository.save(script);
    
    job.progressToNextStep();
    await this.jobRepository.save(job);

    return savedScript;
  }

  private buildPrompt(persona?: string, style?: string, language?: string): string {
    const basePrompt = `Generate a video script in ${language || 'English'} based on the provided sources.`;
    const personaPrompt = persona ? ` Use the following persona: ${persona}.` : '';
    const stylePrompt = style ? ` Apply this style: ${style}.` : '';
    
    return `${basePrompt}${personaPrompt}${stylePrompt}
    
    Requirements:
    - Create an engaging introduction
    - Structure content in clear sections
    - Include citations for all claims
    - Add a call-to-action at the end
    - Keep the tone appropriate for video content`;
  }

  private generateId(): string {
    return `script_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}