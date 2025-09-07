import { Injectable } from '@nestjs/common';
import { ResearchSourcesUseCase } from '../../application/use-cases/research-sources.use-case';
import { GenerateScriptUseCase } from '../../application/use-cases/generate-script.use-case';
import { GenerateNarrationUseCase } from '../../application/use-cases/generate-narration.use-case';
import { RenderVideoUseCase } from '../../application/use-cases/render-video.use-case';
import { ProgressGateway } from '../websockets/progress.gateway';

@Injectable()
export class JobProcessorService {
  constructor(
    private researchSourcesUseCase: ResearchSourcesUseCase,
    private generateScriptUseCase: GenerateScriptUseCase,
    private generateNarrationUseCase: GenerateNarrationUseCase,
    private renderVideoUseCase: RenderVideoUseCase,
    private progressGateway: ProgressGateway,
  ) {}

  async processJob(jobId: string, query: string, keywords: string[]) {
    console.log(`🔄 Processing job ${jobId} with query: ${query}`);
    
    try {
      // Initialize progress
      this.progressGateway.emitJobProgress({
        jobId,
        status: 'RESEARCHING',
        currentStep: 'research',
        completedSteps: [],
        progress: 0,
        message: 'Iniciando pesquisa de fontes...'
      });

      // 1. Research phase
      console.log('📚 Starting research phase...');
      await this.researchSourcesUseCase.execute(jobId, query, keywords);
      console.log('✅ Research completed');
      
      this.progressGateway.emitJobProgress({
        jobId,
        status: 'SCRIPTING',
        currentStep: 'script',
        completedSteps: ['research'],
        progress: 25,
        message: 'Pesquisa concluída. Gerando roteiro...'
      });

      // Wait a moment before script generation
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 2. Script generation phase  
      console.log('✍️ Starting script generation...');
      await this.generateScriptUseCase.execute(jobId);
      console.log('✅ Script generation completed');
      
      this.progressGateway.emitJobProgress({
        jobId,
        status: 'NARRATING',
        currentStep: 'narration',
        completedSteps: ['research', 'script'],
        progress: 50,
        message: 'Roteiro criado. Gerando narração...'
      });
      
      // Wait a moment before narration
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 3. Narration phase
      console.log('🎤 Starting narration generation...');
      await this.generateNarrationUseCase.execute(jobId);
      console.log('✅ Narration generation completed');
      
      this.progressGateway.emitJobProgress({
        jobId,
        status: 'RENDERING',
        currentStep: 'render',
        completedSteps: ['research', 'script', 'narration'],
        progress: 75,
        message: 'Narração concluída. Renderizando vídeo...'
      });
      
      // Wait a moment before rendering
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 4. Video rendering phase
      console.log('🎬 Starting video rendering...');
      const render = await this.renderVideoUseCase.execute(jobId, 'final');
      console.log('✅ Video rendering completed');
      
      this.progressGateway.emitJobProgress({
        jobId,
        status: 'COMPLETED',
        currentStep: 'completed',
        completedSteps: ['research', 'script', 'narration', 'render'],
        progress: 100,
        message: 'Vídeo criado com sucesso!'
      });
      
      this.progressGateway.emitJobCompleted(jobId, render.getPath());
      
      console.log('🎉 VÍDEO COMPLETO CRIADO COM SUCESSO! 🎥');
      
    } catch (error) {
      console.error(`❌ Error processing job ${jobId}:`, error);
      this.progressGateway.emitJobFailed(jobId, error.message);
      throw error;
    }
  }
}