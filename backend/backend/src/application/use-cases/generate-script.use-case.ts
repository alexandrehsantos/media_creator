import { Script, ScriptSection, Citation } from '../../domain/entities/script.entity';
import { Source } from '../../domain/entities/source.entity';
import { Job } from '../../domain/entities/job.entity';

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

export interface SourceRepository {
  save(source: Source): Promise<Source>;
  findByJobId(jobId: string): Promise<Source[]>;
  findByUrl(url: string): Promise<Source | null>;
}

export interface JobRepository {
  save(job: Job): Promise<Job>;
  findById(id: string): Promise<Job | null>;
  findByProjectId(projectId: string): Promise<Job[]>;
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
    let generatedScript;
    
    try {
      generatedScript = await this.llmAdapter.generateScript(prompt, compatibleSources);
    } catch (error) {
      console.warn('Falha no LLM real, gerando script de fallback:', error.message);
      generatedScript = this.createFallbackScript(compatibleSources, job.getNarrationLanguage());
    }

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

  private createFallbackScript(sources: Source[], language: string): any {
    const mainTopic = sources[0]?.getTitle() || 'Tópico Principal';
    const citations = sources.map(s => ({
      source: s.getUrl(),
      title: s.getTitle(),
      author: s.getAuthor() || 'Autor desconhecido'
    }));

    const sections = [
      {
        title: 'Introdução',
        content: `Bem-vindos ao nosso vídeo sobre ${mainTopic}. Hoje vamos explorar este fascinante assunto em detalhes.`,
        duration: 15
      },
      {
        title: 'Desenvolvimento',
        content: sources.map(s => s.getExcerpt()).slice(0, 3).join(' '),
        duration: 120
      },
      {
        title: 'Conclusão',
        content: `Esperamos que tenham gostado desta apresentação sobre ${mainTopic}. Não esquecem de curtir e se inscrever!`,
        duration: 15
      }
    ];

    const fullContent = sections.map(s => s.content).join('\n\n');

    console.log(`📝 Script de fallback gerado com ${sections.length} seções`);
    
    return {
      content: fullContent,
      sections,
      citations
    };
  }
}