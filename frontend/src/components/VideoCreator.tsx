import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { jobsApi } from '../services/api';
import type { CreateJobRequest } from '../types';

const VideoCreator: React.FC = () => {
  const [formData, setFormData] = useState<CreateJobRequest>({
    projectId: 'demo_project_001',
    theme: '',
    keywords: [],
    narrationLanguage: 'pt-BR',
    subtitleLanguage: 'pt-BR',
    platformTargets: ['youtube'],
    targetDuration: 60,
    persona: '',
  });

  const [keywordInput, setKeywordInput] = useState('');

  const createJobMutation = useMutation({
    mutationFn: jobsApi.create,
    onSuccess: (data) => {
      console.log('✅ Job criado com sucesso:', data);
      alert(`✅ Job criado com sucesso! ID: ${data.id}\n\nVá para a aba "Meus Jobs" para acompanhar o progresso!`);
      // Reset form
      setFormData({
        projectId: 'demo_project_001',
        theme: '',
        keywords: [],
        narrationLanguage: 'pt-BR',
        subtitleLanguage: 'pt-BR',
        platformTargets: ['youtube'],
        targetDuration: 60,
        persona: '',
      });
      setKeywordInput('');
    },
    onError: (error: any) => {
      console.error('❌ Erro ao criar job:', error);
      const errorMsg = error?.response?.data?.message || error?.message || 'Erro desconhecido';
      alert(`❌ Erro ao criar job: ${errorMsg}\n\nVerifique o console para mais detalhes.`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted', formData);
    
    if (!formData.theme.trim()) {
      alert('⚠️ Por favor, insira um tema para o vídeo.');
      return;
    }
    if (formData.keywords.length === 0) {
      alert('⚠️ Por favor, adicione pelo menos uma palavra-chave.');
      return;
    }
    
    console.log('Creating job with data:', formData);
    createJobMutation.mutate(formData);
  };

  const addKeyword = () => {
    if (keywordInput.trim() && !formData.keywords.includes(keywordInput.trim())) {
      setFormData({
        ...formData,
        keywords: [...formData.keywords, keywordInput.trim()],
      });
      setKeywordInput('');
    }
  };

  const removeKeyword = (keyword: string) => {
    setFormData({
      ...formData,
      keywords: formData.keywords.filter(k => k !== keyword),
    });
  };

  const togglePlatform = (platform: string) => {
    if (formData.platformTargets.includes(platform)) {
      setFormData({
        ...formData,
        platformTargets: formData.platformTargets.filter(p => p !== platform),
      });
    } else {
      setFormData({
        ...formData,
        platformTargets: [...formData.platformTargets, platform],
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-purple-500/20 p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">🎬 Criar Novo Vídeo</h2>
          <p className="text-purple-300">
            Gere vídeos automaticamente usando IA. Pesquisa no Google + Hugging Face LLM, tudo 100% gratuito!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Tema */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-2">
              🎯 Tema do Vídeo *
            </label>
            <input
              type="text"
              value={formData.theme}
              onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
              placeholder="Ex: João 3:16, Mudanças Climáticas, História do Brasil..."
              className="w-full px-4 py-3 bg-black/40 border border-purple-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors"
            />
          </div>

          {/* Palavras-chave */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-2">
              🏷️ Palavras-chave *
            </label>
            <div className="flex space-x-2 mb-3">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                placeholder="Digite uma palavra-chave e pressione Enter"
                className="flex-1 px-4 py-2 bg-black/40 border border-purple-500/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="button"
                onClick={addKeyword}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Adicionar
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.keywords.map((keyword) => (
                <span
                  key={keyword}
                  className="inline-flex items-center px-3 py-1 bg-purple-600/20 text-purple-300 text-sm rounded-full"
                >
                  {keyword}
                  <button
                    type="button"
                    onClick={() => removeKeyword(keyword)}
                    className="ml-2 hover:text-purple-100"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Persona */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-2">
              👤 Persona (Opcional)
            </label>
            <select
              value={formData.persona}
              onChange={(e) => setFormData({ ...formData, persona: e.target.value })}
              className="w-full px-4 py-3 bg-black/40 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Selecione uma persona...</option>
              <option value="Pastor carismático e acolhedor">🙏 Pastor carismático e acolhedor</option>
              <option value="Professor universitário">🎓 Professor universitário</option>
              <option value="Youtuber jovem e descontraído">📱 Youtuber jovem e descontraído</option>
              <option value="Narrador profissional">🎙️ Narrador profissional</option>
              <option value="Educador infantil">👶 Educador infantil</option>
            </select>
          </div>

          {/* Idiomas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-purple-300 mb-2">
                🗣️ Idioma da Narração
              </label>
              <select
                value={formData.narrationLanguage}
                onChange={(e) => setFormData({ ...formData, narrationLanguage: e.target.value })}
                className="w-full px-4 py-3 bg-black/40 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="pt-BR">🇧🇷 Português (Brasil)</option>
                <option value="en-US">🇺🇸 English (US)</option>
                <option value="es-ES">🇪🇸 Español</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-purple-300 mb-2">
                📝 Idioma das Legendas
              </label>
              <select
                value={formData.subtitleLanguage}
                onChange={(e) => setFormData({ ...formData, subtitleLanguage: e.target.value })}
                className="w-full px-4 py-3 bg-black/40 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="pt-BR">🇧🇷 Português (Brasil)</option>
                <option value="en-US">🇺🇸 English (US)</option>
                <option value="es-ES">🇪🇸 Español</option>
              </select>
            </div>
          </div>

          {/* Duração */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-2">
              ⏱️ Duração Desejada (segundos)
            </label>
            <select
              value={formData.targetDuration}
              onChange={(e) => setFormData({ ...formData, targetDuration: parseInt(e.target.value) })}
              className="w-full px-4 py-3 bg-black/40 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value={30}>30s - Short</option>
              <option value={60}>1min - YouTube Shorts</option>
              <option value={180}>3min - Explicativo curto</option>
              <option value={300}>5min - Conteúdo médio</option>
              <option value={600}>10min - Conteúdo longo</option>
            </select>
          </div>

          {/* Plataformas */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-2">
              📱 Plataformas de Destino
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { id: 'youtube', name: 'YouTube', icon: '🎥' },
                { id: 'instagram', name: 'Instagram', icon: '📸' },
                { id: 'tiktok', name: 'TikTok', icon: '🎵' },
                { id: 'facebook', name: 'Facebook', icon: '👥' },
              ].map((platform) => (
                <button
                  key={platform.id}
                  type="button"
                  onClick={() => togglePlatform(platform.id)}
                  className={`flex items-center justify-center space-x-2 p-3 rounded-lg border transition-colors ${
                    formData.platformTargets.includes(platform.id)
                      ? 'bg-purple-600 border-purple-500 text-white'
                      : 'bg-black/20 border-purple-500/30 text-purple-300 hover:bg-purple-600/20'
                  }`}
                >
                  <span>{platform.icon}</span>
                  <span className="text-sm">{platform.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={createJobMutation.isPending}
              onClick={() => console.log('🔥 Submit button clicked!')}
              className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-105"
            >
              {createJobMutation.isPending ? (
                <span className="flex items-center justify-center space-x-2">
                  <span>⏳</span>
                  <span>Criando vídeo...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center space-x-2">
                  <span>🚀</span>
                  <span>Criar Vídeo</span>
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VideoCreator;