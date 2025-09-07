import { Injectable } from '@nestjs/common';
import { FFmpegAdapter, VideoConfig, VideoResult } from '../../application/use-cases/render-video.use-case';
import { AIImageSearchAdapter, ImageSearchResult } from './ai-image-search.adapter';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import * as path from 'path';

interface VideoScene {
  startTime: number;
  duration: number;
  text: string;
  imagePath?: string;
  subtitleText?: string;
}

@Injectable()
export class ComplexVideoAdapter implements FFmpegAdapter {
  
  constructor(private imageSearchAdapter: AIImageSearchAdapter) {}
  
  async createVideo(config: VideoConfig): Promise<VideoResult> {
    console.log(`🎬 Criando vídeo COMPLEXO: ${config.outputPath}`);
    
    const outputDir = path.dirname(config.outputPath);
    await fs.mkdir(outputDir, { recursive: true });
    
    // 1. Generate visual prompts using AI
    const scriptContent = config.titleText || 'Vídeo educativo sobre o tema';
    const imagePrompts = await this.imageSearchAdapter.generateImagePrompts(scriptContent);
    console.log(`🔍 Prompts para imagens: ${imagePrompts.join(', ')}`);
    
    // 2. Search and download images
    const images = await this.searchAndDownloadImages(imagePrompts, config.outputPath);
    
    // 3. Get audio duration
    const audioDuration = await this.getAudioDuration(config.audioPath);
    
    // 4. Create scenes based on content
    const scenes = this.createScenes(scriptContent, images, audioDuration);
    
    // 5. Generate complex video with multiple scenes
    const videoResult = await this.renderComplexVideo({
      ...config,
      scenes,
      duration: audioDuration
    });
    
    console.log(`✅ Vídeo COMPLEXO criado: ${Math.round(videoResult.fileSize / 1024)}KB, ${Math.round(videoResult.duration)}s`);
    return videoResult;
  }
  
  private async searchAndDownloadImages(prompts: string[], outputPath: string): Promise<string[]> {
    console.log(`📥 Baixando imagens para o vídeo...`);
    
    const imageDir = path.join(path.dirname(outputPath), '../temp/images');
    await fs.mkdir(imageDir, { recursive: true });
    
    const imagePaths: string[] = [];
    
    // Search images for each prompt
    for (let i = 0; i < Math.min(prompts.length, 3); i++) {
      const prompt = prompts[i];
      try {
        const images = await this.imageSearchAdapter.searchImages([prompt], 1);
        if (images.length > 0) {
          const imagePath = path.join(imageDir, `scene_${i}.jpg`);
          await this.imageSearchAdapter.downloadImage(images[0].url, imagePath);
          imagePaths.push(imagePath);
        }
      } catch (error) {
        console.warn(`⚠️ Erro ao baixar imagem para "${prompt}": ${error.message}`);
      }
    }
    
    console.log(`✅ ${imagePaths.length} imagens baixadas`);
    return imagePaths;
  }
  
  private createScenes(content: string, imagePaths: string[], totalDuration: number): VideoScene[] {
    const sentences = content
      .split(/[.!?]+/)
      .filter(s => s.trim().length > 0)
      .map(s => s.trim());
    
    const sceneDuration = totalDuration / Math.max(sentences.length, imagePaths.length);
    const scenes: VideoScene[] = [];
    
    for (let i = 0; i < sentences.length; i++) {
      scenes.push({
        startTime: i * sceneDuration,
        duration: sceneDuration,
        text: sentences[i],
        imagePath: imagePaths[i % imagePaths.length] || imagePaths[0],
        subtitleText: sentences[i]
      });
    }
    
    console.log(`🎬 Criadas ${scenes.length} cenas de vídeo`);
    return scenes;
  }
  
  private async renderComplexVideo(config: any): Promise<VideoResult> {
    console.log(`🎬 Renderizando vídeo com ${config.scenes.length} cenas...`);
    
    // Create input list for FFmpeg
    const inputsAndFilters = await this.buildComplexFFmpegCommand(config);
    
    return new Promise((resolve, reject) => {
      const ffmpegArgs = [
        // Multiple image inputs
        ...inputsAndFilters.inputs,
        
        // Audio input
        ...(config.audioPath ? ['-i', config.audioPath] : []),
        
        // Complex filter for transitions and overlays
        '-filter_complex', inputsAndFilters.filterComplex,
        
        // Map final video and audio
        '-map', '[final_video]',
        ...(config.audioPath ? ['-map', `${inputsAndFilters.audioIndex}:a`] : []),
        
        // Output settings
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '23',
        '-pix_fmt', 'yuv420p',
        '-r', '30',
        '-t', config.duration.toString(),
        ...(config.audioPath ? ['-c:a', 'aac', '-b:a', '128k', '-shortest'] : []),
        
        '-y',
        config.outputPath
      ];
      
      console.log(`🎬 FFmpeg COMPLEXO (${ffmpegArgs.length} args)`);
      
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      let stderr = '';
      ffmpeg.stderr.on('data', (data) => {
        const output = data.toString();
        stderr += output;
        // Show progress
        if (output.includes('time=')) {
          const timeMatch = output.match(/time=(\d{2}):(\d{2}):(\d{2})/);
          if (timeMatch) {
            const seconds = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]);
            const progress = Math.min(100, (seconds / config.duration) * 100);
            if (progress % 10 < 1) console.log(`🎬 Progresso: ${progress.toFixed(0)}%`);
          }
        }
      });
      
      ffmpeg.on('close', async (code) => {
        if (code === 0) {
          try {
            const stats = await fs.stat(config.outputPath);
            
            // Cleanup temp images
            for (const scene of config.scenes) {
              if (scene.imagePath) {
                await fs.unlink(scene.imagePath).catch(() => {});
              }
            }
            
            resolve({
              path: config.outputPath,
              duration: config.duration,
              resolution: '1920x1080',
              fileSize: stats.size,
              format: 'mp4'
            });
          } catch (error) {
            reject(new Error(`Error reading output file: ${error.message}`));
          }
        } else {
          console.error(`❌ FFmpeg erro: ${stderr.slice(-1000)}`);
          reject(new Error(`FFmpeg failed with code ${code}`));
        }
      });
      
      ffmpeg.on('error', reject);
    });
  }
  
  private async buildComplexFFmpegCommand(config: any): Promise<{inputs: string[], filterComplex: string, audioIndex: number}> {
    const inputs: string[] = [];
    const filterParts: string[] = [];
    
    // Add image inputs
    for (let i = 0; i < config.scenes.length; i++) {
      const scene = config.scenes[i];
      if (scene.imagePath) {
        inputs.push('-loop', '1', '-t', scene.duration.toString(), '-i', scene.imagePath);
      }
    }
    
    // Scale and add text overlays to each image
    for (let i = 0; i < config.scenes.length; i++) {
      const scene = config.scenes[i];
      const inputIndex = i;
      const outputLabel = `scene_${i}`;
      
      filterParts.push(
        `[${inputIndex}:v]scale=1920:1080,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${scene.text.replace(/'/g, "\\'")}':fontcolor=white:fontsize=36:x=50:y=50:fontcolor_expr=ffffff:box=1:boxcolor=black@0.5:boxborderw=5[${outputLabel}]`
      );
    }
    
    // Concatenate all scenes with fade transitions
    if (config.scenes.length > 1) {
      const sceneLabels = config.scenes.map((_, i) => `[scene_${i}]`).join('');
      filterParts.push(`${sceneLabels}concat=n=${config.scenes.length}:v=1:a=0[final_video]`);
    } else {
      filterParts.push(`[scene_0]copy[final_video]`);
    }
    
    return {
      inputs,
      filterComplex: filterParts.join(';'),
      audioIndex: config.scenes.length // Audio comes after all image inputs
    };
  }
  
  private async getAudioDuration(audioPath?: string): Promise<number> {
    if (!audioPath) return 30; // Default duration
    
    return new Promise((resolve, reject) => {
      const ffprobe = spawn('ffprobe', [
        '-v', 'quiet',
        '-show_entries', 'format=duration',
        '-of', 'csv=p=0',
        audioPath
      ]);
      
      let output = '';
      ffprobe.stdout.on('data', (data) => output += data.toString());
      
      ffprobe.on('close', (code) => {
        if (code === 0) {
          const duration = parseFloat(output.trim());
          resolve(duration || 30);
        } else {
          resolve(30); // Fallback
        }
      });
      
      ffprobe.on('error', () => resolve(30));
    });
  }
  
  async generateSubtitles(script: string, audioPath: string, language: string): Promise<string> {
    console.log(`📝 Gerando legendas sincronizadas...`);
    
    const subtitlePath = audioPath.replace(/\.[^/.]+$/, '.srt');
    const sentences = script.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const audioDuration = await this.getAudioDuration(audioPath);
    const timePerSentence = audioDuration / sentences.length;
    
    let srtContent = '';
    sentences.forEach((sentence, index) => {
      const startTime = this.formatSRTTime(index * timePerSentence);
      const endTime = this.formatSRTTime((index + 1) * timePerSentence);
      
      srtContent += `${index + 1}\n${startTime} --> ${endTime}\n${sentence.trim()}\n\n`;
    });
    
    await fs.writeFile(subtitlePath, srtContent, 'utf8');
    console.log(`✅ Legendas criadas: ${subtitlePath}`);
    return subtitlePath;
  }
  
  private formatSRTTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
  }
}