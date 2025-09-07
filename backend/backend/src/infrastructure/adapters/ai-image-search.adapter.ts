import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface ImageSearchResult {
  url: string;
  title: string;
  description?: string;
  width?: number;
  height?: number;
}

export interface AIImageSearchAdapter {
  searchImages(keywords: string[], count: number): Promise<ImageSearchResult[]>;
  downloadImage(url: string, savePath: string): Promise<string>;
  generateImagePrompts(content: string): Promise<string[]>;
}

@Injectable()
export class AIImageSearchAdapter implements AIImageSearchAdapter {
  
  async searchImages(keywords: string[], count: number = 5): Promise<ImageSearchResult[]> {
    console.log(`🔍 Pesquisando ${count} imagens para: ${keywords.join(', ')}`);
    
    try {
      // Use Unsplash API (free, no API key needed for basic search)
      const query = keywords.join(' ');
      const response = await axios.get(`https://source.unsplash.com/1920x1080/?${encodeURIComponent(query)}`, {
        timeout: 10000,
        maxRedirects: 5
      });
      
      // Unsplash redirects to actual image, get the final URL
      const imageUrl = response.request.res.responseUrl || response.config.url;
      
      // For now, return multiple variations of the same search
      const images: ImageSearchResult[] = [];
      for (let i = 0; i < count; i++) {
        images.push({
          url: `https://source.unsplash.com/1920x1080/?${encodeURIComponent(query)}&sig=${i}`,
          title: `${keywords[0]} - Image ${i + 1}`,
          description: `Imagem relacionada a: ${keywords.join(', ')}`,
          width: 1920,
          height: 1080
        });
      }
      
      console.log(`✅ Encontradas ${images.length} imagens`);
      return images;
      
    } catch (error) {
      console.warn(`⚠️ Erro na busca de imagens: ${error.message}`);
      return this.getFallbackImages(keywords, count);
    }
  }
  
  async downloadImage(url: string, savePath: string): Promise<string> {
    try {
      console.log(`📥 Baixando imagem: ${url}`);
      
      const response = await axios.get(url, {
        responseType: 'stream',
        timeout: 30000
      });
      
      // Ensure directory exists
      const dir = path.dirname(savePath);
      await fs.mkdir(dir, { recursive: true });
      
      // Save image
      const writer = require('fs').createWriteStream(savePath);
      response.data.pipe(writer);
      
      return new Promise((resolve, reject) => {
        writer.on('finish', () => {
          console.log(`✅ Imagem salva: ${savePath}`);
          resolve(savePath);
        });
        writer.on('error', reject);
      });
      
    } catch (error) {
      console.warn(`⚠️ Erro ao baixar imagem: ${error.message}`);
      throw error;
    }
  }
  
  async generateImagePrompts(content: string): Promise<string[]> {
    console.log(`🤖 Gerando prompts visuais com AI local...`);
    
    try {
      // Call local Ollama Mistral
      const response = await axios.post('http://localhost:11434/api/generate', {
        model: 'mistral',
        prompt: `Based on this content, generate 5 visual search keywords for finding relevant images. Content: "${content}". 

Please respond with ONLY 5 keywords separated by commas, no explanations:`,
        stream: false
      }, {
        timeout: 30000
      });
      
      const generatedText = response.data.response;
      const prompts = generatedText
        .split(',')
        .map((p: string) => p.trim().toLowerCase())
        .filter((p: string) => p.length > 0)
        .slice(0, 5);
      
      console.log(`✅ Prompts gerados: ${prompts.join(', ')}`);
      return prompts;
      
    } catch (error) {
      console.warn(`⚠️ AI local indisponível, usando extração básica: ${error.message}`);
      return this.extractBasicKeywords(content);
    }
  }
  
  private extractBasicKeywords(content: string): string[] {
    // Fallback: extract basic keywords from content
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)
      .slice(0, 5);
    
    return words.length > 0 ? words : ['technology', 'business', 'modern', 'professional', 'digital'];
  }
  
  private getFallbackImages(keywords: string[], count: number): ImageSearchResult[] {
    // Fallback to placeholder images
    const baseUrl = 'https://via.placeholder.com/1920x1080';
    const colors = ['4A90E2', '7ED321', 'F5A623', 'D0021B', '9013FE'];
    
    return Array.from({ length: count }, (_, i) => ({
      url: `${baseUrl}/${colors[i % colors.length]}/FFFFFF?text=${encodeURIComponent(keywords[0] || 'Image')}`,
      title: `${keywords[0] || 'Placeholder'} - ${i + 1}`,
      description: `Fallback image for: ${keywords.join(', ')}`,
      width: 1920,
      height: 1080
    }));
  }
}