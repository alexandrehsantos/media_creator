import axios from 'axios';
import type { Job, CreateJobRequest, ApproveResearchRequest } from '../types';

const API_BASE_URL = 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const jobsApi = {
  // Criar um novo job
  create: async (data: CreateJobRequest): Promise<Job> => {
    console.log('Creating job with data:', data);
    console.log('API URL:', `${API_BASE_URL}/jobs`);
    
    try {
      const response = await api.post('/jobs', data);
      console.log('Job creation response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Job creation error:', error);
      throw error;
    }
  },

  // Listar todos os jobs
  list: async (): Promise<Job[]> => {
    console.log('Fetching jobs from:', `${API_BASE_URL}/jobs`);
    try {
      const response = await api.get('/jobs');
      console.log('Jobs API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Jobs API error:', error);
      throw error;
    }
  },

  // Buscar um job específico
  get: async (id: string): Promise<Job> => {
    const response = await api.get(`/jobs/${id}`);
    return response.data;
  },

  // Aprovar pesquisa e iniciar geração de script
  approveResearch: async (id: string, data: ApproveResearchRequest): Promise<{ message: string }> => {
    const response = await api.post(`/jobs/${id}/research/approve`, data);
    return response.data;
  },

  // Aprovar script
  approveScript: async (id: string, data: { approved: boolean }): Promise<{ message: string }> => {
    const response = await api.post(`/jobs/${id}/script/approve`, data);
    return response.data;
  },

  // Renderizar preview
  renderPreview: async (id: string): Promise<{ message: string }> => {
    const response = await api.post(`/jobs/${id}/render/preview`);
    return response.data;
  },

  // Renderizar final
  renderFinal: async (id: string): Promise<{ message: string }> => {
    const response = await api.post(`/jobs/${id}/render/final`);
    return response.data;
  },

  // Publicar no YouTube
  publishYoutube: async (id: string, data: { title: string; description: string }): Promise<{ message: string }> => {
    const response = await api.post(`/jobs/${id}/publish/youtube`, data);
    return response.data;
  },
};

export default api;