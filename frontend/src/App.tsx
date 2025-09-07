import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import VideoCreator from './components/VideoCreator';
import JobsList from './components/JobsList';

const queryClient = new QueryClient();

function App() {
  const [activeTab, setActiveTab] = useState('creator');

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        {/* Header */}
        <header className="bg-black/20 backdrop-blur-sm border-b border-purple-500/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <span className="text-2xl">✨</span>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Media Creator
                  </h1>
                </div>
                <div className="hidden md:block">
                  <span className="text-sm text-purple-300">Sistema de Geração de Vídeos</span>
                </div>
              </div>
              <div className="text-xs text-purple-300">
                v1.0.0 | João 3:16 Ready
              </div>
            </div>
          </div>
        </header>

        {/* Navigation */}
        <nav className="bg-black/10 backdrop-blur-sm border-b border-purple-500/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-8">
              <button
                onClick={() => setActiveTab('creator')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'creator'
                    ? 'border-purple-500 text-purple-400'
                    : 'border-transparent text-gray-300 hover:text-purple-300 hover:border-purple-300'
                }`}
              >
                <span>🎬</span>
                <span>Criar Vídeo</span>
              </button>
              <button
                onClick={() => setActiveTab('jobs')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'jobs'
                    ? 'border-purple-500 text-purple-400'
                    : 'border-transparent text-gray-300 hover:text-purple-300 hover:border-purple-300'
                }`}
              >
                <span>📋</span>
                <span>Meus Jobs</span>
              </button>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === 'creator' && <VideoCreator />}
          {activeTab === 'jobs' && <JobsList />}
        </main>

        {/* Footer */}
        <footer className="bg-black/20 backdrop-blur-sm border-t border-purple-500/20 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="text-center text-sm text-purple-300">
              <p className="flex items-center justify-center space-x-2">
                <span>▶️</span>
                <span>Sistema 100% gratuito • Google Search + Hugging Face LLM</span>
              </p>
            </div>
          </div>
        </footer>
      </div>
    </QueryClientProvider>
  );
}

export default App;
