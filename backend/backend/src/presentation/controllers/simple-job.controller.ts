import { Controller, Post, Get, Body, Param, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CreateJobUseCase } from '../../application/use-cases/create-job.use-case';
import type { CreateJobDto } from '../../application/use-cases/create-job.use-case';
import { JobProcessorService } from '../../infrastructure/services/job-processor.service';
import { PrismaJobRepository } from '../../infrastructure/database/repositories/prisma-job.repository';

@ApiTags('jobs')
@Controller('api/v1/jobs')
export class SimpleJobController {
  constructor(
    private readonly createJobUseCase: CreateJobUseCase,
    private readonly jobProcessorService: JobProcessorService,
    private readonly jobRepository: PrismaJobRepository,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new job' })
  @ApiResponse({ status: 201, description: 'Job created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async createJob(@Body() createJobDto: CreateJobDto) {
    try {
      const job = await this.createJobUseCase.execute(createJobDto);
      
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
  @ApiResponse({ status: 200, description: 'Jobs retrieved successfully' })
  async getAllJobs() {
    try {
      const jobs = await this.jobRepository.findAll();
      return jobs.map(job => ({
        id: job.getId(),
        projectId: job.getProjectId(),
        status: job.getStatus(),
        steps: job.getSteps(),
        platformTargets: job.getPlatformTargets(),
        narrationLanguage: job.getNarrationLanguage(),
        subtitleLanguage: job.getSubtitleLanguage(),
      }));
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
        projectId: job.getProjectId(),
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

  @Post(':id/research/approve')
  @ApiOperation({ summary: 'Approve research sources and start processing' })
  @ApiResponse({ status: 200, description: 'Processing started' })
  async approveResearch(
    @Param('id') id: string,
    @Body() body: { approvedSourceIds?: string[], query?: string, keywords?: string[] }
  ) {
    try {
      const job = await this.jobRepository.findById(id);
      if (!job) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }

      // Start processing in background
      setImmediate(async () => {
        try {
          await this.jobProcessorService.processJob(
            id, 
            body.query || 'Default query', 
            body.keywords || []
          );
        } catch (error) {
          console.error(`Error processing job ${id}:`, error);
        }
      });

      return { message: 'Research approved, script generation started' };
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Failed to approve research',
        HttpStatus.BAD_REQUEST
      );
    }
  }
}