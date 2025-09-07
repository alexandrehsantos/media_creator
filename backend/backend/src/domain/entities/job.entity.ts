export enum JobStatus {
  PENDING = 'PENDING',
  RESEARCHING = 'RESEARCHING',
  SCRIPTING = 'SCRIPTING',
  NARRATING = 'NARRATING',
  RENDERING = 'RENDERING',
  PUBLISHING = 'PUBLISHING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface JobStep {
  name: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export class Job {
  private steps: JobStep[] = [];
  private status: JobStatus = JobStatus.PENDING;

  constructor(
    private readonly id: string,
    private readonly projectId: string,
    private readonly platformTargets: string[],
    private readonly narrationLanguage: string,
    private readonly subtitleLanguage: string,
    private startedAt: Date | null,
    private finishedAt: Date | null,
    private readonly createdAt: Date,
    private updatedAt: Date,
    savedSteps?: any,
    savedStatus?: JobStatus
  ) {
    if (savedSteps && savedStatus) {
      this.steps = savedSteps;
      this.status = savedStatus;
    } else {
      this.initializeSteps();
    }
  }

  private initializeSteps(): void {
    this.steps = [
      { name: 'research', status: 'pending' },
      { name: 'script', status: 'pending' },
      { name: 'narration', status: 'pending' },
      { name: 'render', status: 'pending' },
      { name: 'publish', status: 'pending' }
    ];
  }

  getId(): string {
    return this.id;
  }

  getProjectId(): string {
    return this.projectId;
  }

  getStatus(): JobStatus {
    return this.status;
  }

  getSteps(): JobStep[] {
    return [...this.steps];
  }

  getPlatformTargets(): string[] {
    return [...this.platformTargets];
  }

  getNarrationLanguage(): string {
    return this.narrationLanguage;
  }

  getSubtitleLanguage(): string {
    return this.subtitleLanguage;
  }

  getStartedAt(): Date | null {
    return this.startedAt;
  }

  getFinishedAt(): Date | null {
    return this.finishedAt;
  }

  start(): void {
    if (this.status !== JobStatus.PENDING) {
      throw new Error('Job can only be started from PENDING status');
    }
    this.startedAt = new Date();
    this.status = JobStatus.RESEARCHING;
    this.updateStepStatus('research', 'in_progress');
    this.updatedAt = new Date();
  }

  progressToNextStep(): void {
    const currentStepIndex = this.steps.findIndex(s => s.status === 'in_progress');
    if (currentStepIndex === -1) {
      // Se não há step em progresso, encontra o primeiro step pendente e o inicia
      const pendingStepIndex = this.steps.findIndex(s => s.status === 'pending');
      if (pendingStepIndex === -1) {
        throw new Error('No pending steps to progress to');
      }
      
      this.steps[pendingStepIndex].status = 'in_progress';
      this.steps[pendingStepIndex].startedAt = new Date();
      this.updateStatusBasedOnStep(this.steps[pendingStepIndex].name);
      this.updatedAt = new Date();
      return;
    }

    this.steps[currentStepIndex].status = 'completed';
    this.steps[currentStepIndex].completedAt = new Date();

    if (currentStepIndex < this.steps.length - 1) {
      this.steps[currentStepIndex + 1].status = 'in_progress';
      this.steps[currentStepIndex + 1].startedAt = new Date();
      this.updateStatusBasedOnStep(this.steps[currentStepIndex + 1].name);
    } else {
      this.complete();
    }
    this.updatedAt = new Date();
  }

  private updateStatusBasedOnStep(stepName: string): void {
    const statusMap: Record<string, JobStatus> = {
      research: JobStatus.RESEARCHING,
      script: JobStatus.SCRIPTING,
      narration: JobStatus.NARRATING,
      render: JobStatus.RENDERING,
      publish: JobStatus.PUBLISHING
    };
    this.status = statusMap[stepName] || this.status;
  }

  private updateStepStatus(stepName: string, status: JobStep['status']): void {
    const step = this.steps.find(s => s.name === stepName);
    if (step) {
      step.status = status;
      if (status === 'in_progress') {
        step.startedAt = new Date();
      } else if (status === 'completed' || status === 'failed') {
        step.completedAt = new Date();
      }
    }
  }

  complete(): void {
    this.status = JobStatus.COMPLETED;
    this.finishedAt = new Date();
    this.updatedAt = new Date();
  }

  fail(error: string, stepName?: string): void {
    this.status = JobStatus.FAILED;
    this.finishedAt = new Date();
    if (stepName) {
      const step = this.steps.find(s => s.name === stepName);
      if (step) {
        step.status = 'failed';
        step.error = error;
        step.completedAt = new Date();
      }
    }
    this.updatedAt = new Date();
  }

  canBeRetried(): boolean {
    return this.status === JobStatus.FAILED;
  }
}