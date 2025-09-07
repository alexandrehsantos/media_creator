import { Injectable } from '@nestjs/common';
import { Job, JobStatus } from '../../domain/entities/job.entity';

@Injectable()
export class MockJobService {
  private jobs: Map<string, any> = new Map();
  
  constructor() {
    // Criar job de demonstração sobre João 3:16
    this.initializeDemoJob();
  }

  private initializeDemoJob() {
    const demoJob = {
      id: 'job_joao316_demo',
      projectId: 'project_demo',
      status: JobStatus.RESEARCHING,
      theme: 'João 3:16 - O Amor de Deus',
      keywords: ['João 3:16', 'amor de Deus', 'salvação', 'vida eterna', 'evangelho'],
      narrationLanguage: 'Portuguese',
      subtitleLanguage: 'Portuguese',
      platformTargets: ['youtube'],
      steps: [
        { name: 'research', status: 'completed', completedAt: new Date() },
        { name: 'script', status: 'in_progress', startedAt: new Date() },
        { name: 'narration', status: 'pending' },
        { name: 'render', status: 'pending' },
        { name: 'publish', status: 'pending' }
      ],
      sources: [
        {
          id: 'source_1',
          url: 'https://www.bibliaonline.com.br/nvi/jo/3',
          title: 'João 3:16 - Bíblia Online',
          excerpt: 'Porque Deus tanto amou o mundo que deu o seu Filho Unigênito, para que todo o que nele crer não pereça, mas tenha a vida eterna.',
          author: 'Bíblia Sagrada',
          license: 'public domain'
        },
        {
          id: 'source_2',
          url: 'https://pt.wikipedia.org/wiki/João_3:16',
          title: 'João 3:16 - Wikipedia',
          excerpt: 'João 3:16 é um dos versículos mais citados da Bíblia cristã, considerado um resumo central da fé cristã.',
          author: 'Wikipedia',
          license: 'CC BY-SA'
        }
      ],
      script: {
        id: 'script_1',
        language: 'Portuguese',
        bodyMd: `# João 3:16 - O Amor Infinito de Deus

## Introdução
Hoje vamos explorar um dos versículos mais poderosos e amados da Bíblia: João 3:16.

## O Contexto
Jesus estava conversando com Nicodemos, um fariseu que veio procurá-lo à noite. Neste diálogo profundo, Jesus revela a essência do plano de salvação de Deus.

## O Versículo
"Porque Deus tanto amou o mundo que deu o seu Filho Unigênito, para que todo o que nele crer não pereça, mas tenha a vida eterna." (João 3:16)

## Análise Profunda

### "Porque Deus tanto amou o mundo"
- O amor de Deus é universal e incondicional
- Abrange toda a humanidade, sem distinção
- É um amor ativo, que toma iniciativa

### "Que deu o seu Filho Unigênito"
- O maior presente já dado
- Jesus Cristo, único e incomparável
- O sacrifício supremo do Pai

### "Para que todo o que nele crer"
- A salvação está disponível para todos
- Requer apenas fé genuína
- Não depende de obras ou méritos

### "Não pereça, mas tenha a vida eterna"
- Libertação da condenação
- Promessa de eternidade com Deus
- Vida abundante que começa agora

## Aplicação Prática
Este versículo nos convida a:
1. Reconhecer o imenso amor de Deus
2. Aceitar Jesus como Salvador pessoal
3. Viver na certeza da vida eterna
4. Compartilhar esta mensagem de esperança

## Conclusão
João 3:16 é mais que um versículo - é a essência do Evangelho. É o convite de Deus para uma vida transformada pelo Seu amor infinito.`,
        outline: [
          { title: 'Introdução', content: 'Apresentação do versículo', duration: 15, order: 0 },
          { title: 'Contexto', content: 'Jesus e Nicodemos', duration: 20, order: 1 },
          { title: 'O Versículo', content: 'Leitura de João 3:16', duration: 10, order: 2 },
          { title: 'Análise', content: 'Explicação detalhada', duration: 60, order: 3 },
          { title: 'Aplicação', content: 'Como aplicar na vida', duration: 30, order: 4 },
          { title: 'Conclusão', content: 'Chamado à ação', duration: 15, order: 5 }
        ],
        citations: [
          { text: 'João 3:16', sourceId: 'source_1', url: 'https://www.bibliaonline.com.br/nvi/jo/3' }
        ]
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.jobs.set(demoJob.id, demoJob);
  }

  async execute(dto: any): Promise<any> {
    const jobId = `job_${Date.now()}`;
    const job = {
      id: jobId,
      ...dto,
      status: JobStatus.PENDING,
      steps: [
        { name: 'research', status: 'pending' },
        { name: 'script', status: 'pending' },
        { name: 'narration', status: 'pending' },
        { name: 'render', status: 'pending' },
        { name: 'publish', status: 'pending' }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.jobs.set(jobId, job);
    return job;
  }

  async save(job: Job): Promise<Job> {
    this.jobs.set(job.getId(), job);
    return job;
  }

  async findById(id: string): Promise<any> {
    return this.jobs.get(id) || null;
  }

  async findByProjectId(projectId: string): Promise<any[]> {
    return Array.from(this.jobs.values()).filter(j => j.projectId === projectId);
  }

  async addJob(queueJob: any): Promise<string> {
    console.log('Mock queue job added:', queueJob);
    return queueJob.id;
  }

  get jobRepository() {
    return this;
  }

  getAllJobs(): any[] {
    return Array.from(this.jobs.values());
  }
}