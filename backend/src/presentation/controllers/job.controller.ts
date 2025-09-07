import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CreateJobDto, CreateJobUseCase } from '../../application/use-cases/create-job.use-case';
import { ResearchSourcesUseCase } from '../../application/use-cases/research-sources.use-case';
import { GenerateScriptUseCase } from '../../application/use-cases/generate-script.use-case';
import { JobQueueService } from '../../infrastructure/queue/job-queue.service';
import { PrismaJobRepository } from '../../infrastructure/database/repositories/prisma-job.repository';

@ApiTags('jobs')
@Controller('api/v1/jobs')
export class JobController {
  constructor(
    private readonly createJobUseCase: CreateJobUseCase,
    private readonly researchSourcesUseCase: ResearchSourcesUseCase,
    private readonly generateScriptUseCase: GenerateScriptUseCase,
    private readonly jobQueueService: JobQueueService,
    private readonly jobRepository: PrismaJobRepository,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new job' })
  @ApiResponse({ status: 201, description: 'Job created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async createJob(@Body() createJobDto: CreateJobDto) {
    try {
      const job = await this.createJobUseCase.execute(createJobDto);
      
      await this.jobQueueService.addJob({
        id: job.getId(),
        type: 'research',
        data: {
          jobId: job.getId(),
          theme: createJobDto.theme,
          keywords: createJobDto.keywords,
        },
      });

      return {
        id: job.getId(),
        status: job.getStatus(),
        steps: job.getSteps(),
      };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to create job',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all jobs' })
  @ApiResponse({ status: 200, description: 'All jobs retrieved' })
  async getAllJobs() {
    try {
      // Para demo, vamos criar um job de João 3:16 automaticamente
      const demoJob = await this.createDemoJob();
      return [demoJob];
    } catch (error: any) {
      throw new HttpException(
        'Failed to retrieve jobs',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job status' })
  @ApiResponse({ status: 200, description: 'Job status retrieved' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  async getJobStatus(@Param('id') id: string) {
    try {
      const job = await this.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      return {
        id: job.getId(),
        status: job.getStatus(),
        steps: job.getSteps(),
        platformTargets: job.getPlatformTargets(),
        narrationLanguage: job.getNarrationLanguage(),
        subtitleLanguage: job.getSubtitleLanguage(),
      };
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Failed to retrieve job status',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  private async createDemoJob() {
    const demoJobDto: CreateJobDto = {
      projectId: 'demo-project-1',
      theme: 'João 3:16 - O Amor de Deus',
      keywords: ['João 3:16', 'amor de Deus', 'salvação', 'vida eterna'],
      narrationLanguage: 'Portuguese',
      subtitleLanguage: 'Portuguese',
      platformTargets: ['youtube'],
      targetDuration: 300,
      persona: 'Pastor educativo e inspirador'
    };

    const job = await this.createJobUseCase.execute(demoJobDto);
    
    // Inicia automaticamente a pesquisa
    setTimeout(async () => {
      try {
        await this.researchSourcesUseCase.execute(
          job.getId(), 
          demoJobDto.theme, 
          demoJobDto.keywords
        );
      } catch (error) {
        console.error('Erro na pesquisa automática:', error);
      }
    }, 1000);

    return {
      id: job.getId(),
      theme: demoJobDto.theme,
      status: job.getStatus(),
      steps: job.getSteps(),
      createdAt: new Date(),
    };
  }

  @Post(':id/research/approve')
  @ApiOperation({ summary: 'Approve research sources' })
  @ApiResponse({ status: 200, description: 'Sources approved' })
  async approveResearch(
    @Param('id') id: string,
    @Body() body: { approvedSourceIds: string[] }
  ) {
    try {
      const job = await this.createJobUseCase.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      await this.jobQueueService.addJob({
        id: `script_${id}`,
        type: 'script',
        data: {
          jobId: id,
          approvedSourceIds: body.approvedSourceIds,
        },
      });

      return { message: 'Research approved, script generation started' };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to approve research',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  @Post(':id/script/approve')
  @ApiOperation({ summary: 'Approve generated script' })
  @ApiResponse({ status: 200, description: 'Script approved' })
  async approveScript(@Param('id') id: string) {
    try {
      const job = await this.createJobUseCase.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      await this.jobQueueService.addJob({
        id: `narration_${id}`,
        type: 'narration',
        data: {
          jobId: id,
        },
      });

      return { message: 'Script approved, narration started' };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to approve script',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  @Post(':id/render/preview')
  @ApiOperation({ summary: 'Generate preview render' })
  @ApiResponse({ status: 200, description: 'Preview generation started' })
  async generatePreview(@Param('id') id: string) {
    try {
      const job = await this.createJobUseCase.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      await this.jobQueueService.addJob({
        id: `render_preview_${id}`,
        type: 'render',
        data: {
          jobId: id,
          quality: 'preview',
        },
        priority: 10,
      });

      return { message: 'Preview generation started' };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to start preview generation',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  @Post(':id/render/final')
  @ApiOperation({ summary: 'Generate final render' })
  @ApiResponse({ status: 200, description: 'Final render started' })
  async generateFinalRender(@Param('id') id: string) {
    try {
      const job = await this.createJobUseCase.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      await this.jobQueueService.addJob({
        id: `render_final_${id}`,
        type: 'render',
        data: {
          jobId: id,
          quality: 'final',
        },
        priority: 5,
      });

      return { message: 'Final render started' };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to start final render',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  @Post(':id/publish/youtube')
  @ApiOperation({ summary: 'Publish to YouTube' })
  @ApiResponse({ status: 200, description: 'Publishing started' })
  async publishToYouTube(
    @Param('id') id: string,
    @Body() body: { title: string; description: string; tags: string[] }
  ) {
    try {
      const job = await this.createJobUseCase.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      await this.jobQueueService.addJob({
        id: `publish_youtube_${id}`,
        type: 'publish',
        data: {
          jobId: id,
          platform: 'youtube',
          metadata: body,
        },
      });

      return { message: 'Publishing to YouTube started' };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to start publishing',
        HttpStatus.BAD_REQUEST
      );
    }
  }
}