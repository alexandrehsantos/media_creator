import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { JobController } from './presentation/controllers/job.controller';

// Infrastructure
import { PrismaService } from './infrastructure/database/prisma.service';
import { PrismaJobRepository } from './infrastructure/database/repositories/prisma-job.repository';
import { PrismaSourceRepository } from './infrastructure/database/repositories/prisma-source.repository';
import { PrismaScriptRepository } from './infrastructure/database/repositories/prisma-script.repository';
import { SerperSearchAdapter } from './infrastructure/adapters/serper-search.adapter';
import { OpenAILLMAdapter } from './infrastructure/adapters/openai-llm.adapter';
import { WebContentScraperAdapter } from './infrastructure/adapters/web-content-scraper.adapter';
import { JobQueueService } from './infrastructure/queue/job-queue.service';

// Use Cases
import { CreateJobUseCase } from './application/use-cases/create-job.use-case';
import { ResearchSourcesUseCase } from './application/use-cases/research-sources.use-case';
import { GenerateScriptUseCase } from './application/use-cases/generate-script.use-case';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [AppController, JobController],
  providers: [
    AppService,
    PrismaService,
    
    // Repositories
    PrismaJobRepository,
    PrismaSourceRepository,
    PrismaScriptRepository,
    
    // Adapters
    SerperSearchAdapter,
    OpenAILLMAdapter,
    WebContentScraperAdapter,
    JobQueueService,
    
    // Use Cases
    CreateJobUseCase,
    ResearchSourcesUseCase,
    GenerateScriptUseCase,
    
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
  ],
})
export class AppModule {}