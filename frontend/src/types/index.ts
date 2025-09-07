export interface Job {
  id: string;
  theme: string;
  status: 'PENDING' | 'RESEARCHING' | 'SCRIPT_GENERATION' | 'COMPLETED' | 'FAILED';
  steps: JobStep[];
  platformTargets?: string[];
  narrationLanguage?: string;
  subtitleLanguage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JobStep {
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

export interface CreateJobRequest {
  projectId: string;
  theme: string;
  keywords: string[];
  narrationLanguage: string;
  subtitleLanguage: string;
  platformTargets: string[];
  targetDuration: number;
  persona?: string;
}

export interface ApproveResearchRequest {
  approvedSourceIds: string[];
  query: string;
  keywords: string[];
}

export interface Source {
  id: string;
  jobId: string;
  url: string;
  title: string;
  author?: string;
  license?: string;
  excerpt: string;
}

export interface Script {
  id: string;
  jobId: string;
  language: string;
  bodyMd: string;
  outline: ScriptSection[];
  citations: Citation[];
}

export interface ScriptSection {
  title: string;
  content: string;
  duration: number;
}

export interface Citation {
  sourceId: string;
  text: string;
  timestamp: number;
}