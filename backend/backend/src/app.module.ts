import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SimpleJobController } from './presentation/controllers/simple-job.controller';

// Infrastructure
import { PrismaService } from './infrastructure/database/prisma.service';
import { PrismaJobRepository } from './infrastructure/database/repositories/prisma-job.repository';
import { PrismaSourceRepository } from './infrastructure/database/repositories/prisma-source.repository';
import { PrismaScriptRepository } from './infrastructure/database/repositories/prisma-script.repository';
import { PrismaProjectRepository } from './infrastructure/database/repositories/prisma-project.repository';
import { PrismaAssetRepository } from './infrastructure/database/repositories/prisma-asset.repository';
import { PrismaRenderRepository } from './infrastructure/database/repositories/prisma-render.repository';
import { SerperSearchAdapter } from './infrastructure/adapters/serper-search.adapter';
import { OpenAILLMAdapter } from './infrastructure/adapters/openai-llm.adapter';
import { WebContentScraperAdapter } from './infrastructure/adapters/web-content-scraper.adapter';
import { EspeakTTSAdapter } from './infrastructure/adapters/espeak-tts.adapter';
import { FFmpegVideoAdapter } from './infrastructure/adapters/ffmpeg-video.adapter';
import { ComplexVideoAdapter } from './infrastructure/adapters/complex-video.adapter';
import { SimpleWorkingVideoAdapter } from './infrastructure/adapters/simple-working-video.adapter';
import { AIImageSearchAdapter } from './infrastructure/adapters/ai-image-search.adapter';
import { JobProcessorService } from './infrastructure/services/job-processor.service';
import { ProgressGateway } from './infrastructure/websockets/progress.gateway';

// Use Cases
import { CreateJobUseCase } from './application/use-cases/create-job.use-case';
import { ResearchSourcesUseCase } from './application/use-cases/research-sources.use-case';
import { GenerateScriptUseCase } from './application/use-cases/generate-script.use-case';
import { GenerateNarrationUseCase } from './application/use-cases/generate-narration.use-case';
import { RenderVideoUseCase } from './application/use-cases/render-video.use-case';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [AppController, SimpleJobController],
  providers: [
    AppService,
    PrismaService,
    
    // Repositories
    PrismaJobRepository,
    PrismaSourceRepository,
    PrismaScriptRepository,
    PrismaProjectRepository,
    PrismaAssetRepository,
    PrismaRenderRepository,
    
    // Adapters
    SerperSearchAdapter,
    OpenAILLMAdapter,
    WebContentScraperAdapter,
    EspeakTTSAdapter,
    FFmpegVideoAdapter,
    ComplexVideoAdapter,
    SimpleWorkingVideoAdapter,
    AIImageSearchAdapter,
    JobProcessorService,
    ProgressGateway,
    
    // Use Cases
    CreateJobUseCase,
    ResearchSourcesUseCase,
    GenerateScriptUseCase,
    GenerateNarrationUseCase,
    RenderVideoUseCase,
    
    // Interface bindings
    {
      provide: 'JobRepository',
      useClass: PrismaJobRepository,
    },
    {
      provide: 'SourceRepository',
      useClass: PrismaSourceRepository,
    },
    {
      provide: 'ScriptRepository',
      useClass: PrismaScriptRepository,
    },
    {
      provide: 'WebSearchAdapter',
      useClass: SerperSearchAdapter,
    },
    {
      provide: 'LLMAdapter',
      useClass: OpenAILLMAdapter,
    },
    {
      provide: 'ProjectRepository',
      useClass: PrismaProjectRepository,
    },
    {
      provide: 'AssetRepository',
      useClass: PrismaAssetRepository,
    },
    {
      provide: 'RenderRepository',
      useClass: PrismaRenderRepository,
    },
    {
      provide: 'TTSAdapter',
      useClass: EspeakTTSAdapter,
    },
    {
      provide: 'FFmpegAdapter',
      useClass: SimpleWorkingVideoAdapter,
    },
  ],
})
export class AppModule {}