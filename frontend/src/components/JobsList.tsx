import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobsApi } from '../services/api';
import type { Job } from '../types';

const JobsList: React.FC = () => {
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: jobs, isLoading, error } = useQuery<Job[]>({
    queryKey: ['jobs'],
    queryFn: jobsApi.list,
    refetchInterval: 5000,
    onSuccess: (data) => {
      console.log('Jobs loaded:', data);
    },
    onError: (error) => {
      console.error('Jobs loading error:', error);
    },
  });

  const approveResearchMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      jobsApi.approveResearch(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      alert('✅ Pesquisa aprovada! Geração de script iniciada.');
    },
  });

  const approveScriptMutation = useMutation({
    mutationFn: ({ id }: { id: string }) => 
      jobsApi.approveScript(id, { approved: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      alert('✅ Script aprovado!');
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300';
      case 'running': return 'bg-blue-500/20 text-blue-300';
      case 'completed': return 'bg-green-500/20 text-green-300';
      case 'failed': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return '⏳';
      case 'running': return '⚡';
      case 'completed': return '✅';
      case 'failed': return '❌';
      default: return '❓';
    }
  };

  const handleApproveResearch = (jobId: string) => {
    const keywords = ['tema principal', 'conteúdo relevante', 'informações importantes'];
    approveResearchMutation.mutate({
      id: jobId,
      data: {
        approvedSourceIds: [],
        query: 'pesquisa aprovada',
        keywords: keywords,
      }
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-purple-500/20 p-8">
          <div className="flex items-center justify-center space-x-2">
            <span className="text-2xl">⏳</span>
            <span className="text-white">Carregando jobs...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-red-500/10 backdrop-blur-sm rounded-lg border border-red-500/20 p-8">
          <div className="flex items-center justify-center space-x-2">
            <span className="text-2xl">❌</span>
            <span className="text-red-300">Erro ao carregar jobs</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-purple-500/20 p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">📋 Meus Jobs</h2>
          <p className="text-purple-300">
            Acompanhe o progresso dos seus vídeos em tempo real
          </p>
        </div>

        {!jobs || jobs.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎬</div>
            <h3 className="text-xl font-semibold text-white mb-2">Nenhum job encontrado</h3>
            <p className="text-purple-300">Crie seu primeiro vídeo na aba "Criar Vídeo"</p>
          </div>
        ) : (
          <div className="space-y-6">
            {jobs.map((job) => (
              <div key={job.id} className="bg-black/20 rounded-lg border border-purple-500/20 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Job #{job.id}</h3>
                    <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${getStatusColor(job.status)}`}>
                      <span>{getStatusIcon(job.status)}</span>
                      <span>{job.status}</span>
                    </div>
                  </div>
                  <div className="text-right text-sm text-purple-300">
                    <div>🎯 {job.platformTargets?.join(', ') || 'N/A'}</div>
                    <div>🗣️ {job.narrationLanguage || 'N/A'}</div>
                  </div>
                </div>

                {/* Pipeline Steps */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
                  {job.steps.map((step, index) => (
                    <div key={step.name} className="flex items-center">
                      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${getStatusColor(step.status)}`}>
                        {getStatusIcon(step.status)}
                      </div>
                      <div className="ml-3 flex-1">
                        <div className="text-sm font-medium text-white capitalize">{step.name}</div>
                        <div className={`text-xs capitalize ${getStatusColor(step.status)}`}>{step.status}</div>
                      </div>
                      {index < job.steps.length - 1 && (
                        <div className="hidden md:block ml-4 w-4 h-0.5 bg-purple-500/30"></div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-3 pt-4 border-t border-purple-500/20">
                  {job.status === 'PENDING' && job.steps[0]?.status === 'pending' && (
                    <button
                      onClick={() => handleApproveResearch(job.id)}
                      disabled={approveResearchMutation.isPending}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-sm rounded-lg transition-colors flex items-center space-x-2"
                    >
                      <span>🔍</span>
                      <span>Iniciar Pesquisa</span>
                    </button>
                  )}
                  
                  {job.steps.find(s => s.name === 'script')?.status === 'completed' && (
                    <button
                      onClick={() => approveScriptMutation.mutate({ id: job.id })}
                      disabled={approveScriptMutation.isPending}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm rounded-lg transition-colors flex items-center space-x-2"
                    >
                      <span>✅</span>
                      <span>Aprovar Script</span>
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedJob(selectedJob === job.id ? null : job.id)}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded-lg transition-colors flex items-center space-x-2"
                  >
                    <span>👁️</span>
                    <span>{selectedJob === job.id ? 'Ocultar' : 'Ver'} Detalhes</span>
                  </button>
                </div>

                {/* Expanded Details */}
                {selectedJob === job.id && (
                  <div className="mt-6 pt-6 border-t border-purple-500/20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                      <div>
                        <h4 className="font-semibold text-white mb-2">📊 Informações do Job</h4>
                        <div className="space-y-1 text-purple-300">
                          <div><strong>ID:</strong> {job.id}</div>
                          <div><strong>Status:</strong> {job.status}</div>
                          <div><strong>Criado em:</strong> {job.createdAt ? new Date(job.createdAt).toLocaleString('pt-BR') : 'N/A'}</div>
                          <div><strong>Atualizado em:</strong> {job.updatedAt ? new Date(job.updatedAt).toLocaleString('pt-BR') : 'N/A'}</div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold text-white mb-2">🎯 Configurações</h4>
                        <div className="space-y-1 text-purple-300">
                          <div><strong>Plataformas:</strong> {job.platformTargets?.join(', ') || 'N/A'}</div>
                          <div><strong>Narração:</strong> {job.narrationLanguage || 'N/A'}</div>
                          <div><strong>Legendas:</strong> {job.subtitleLanguage || 'N/A'}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobsList;