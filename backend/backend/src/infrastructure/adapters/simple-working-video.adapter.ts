import { Injectable } from '@nestjs/common';
import { FFmpegAdapter, VideoConfig, VideoResult } from '../../application/use-cases/render-video.use-case';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import * as path from 'path';

@Injectable()
export class SimpleWorkingVideoAdapter implements FFmpegAdapter {
  
  async createVideo(config: VideoConfig): Promise<VideoResult> {
    console.log(`🎬 Criando vídeo SIMPLES QUE FUNCIONA: ${config.outputPath}`);
    
    const outputDir = path.dirname(config.outputPath);
    await fs.mkdir(outputDir, { recursive: true });
    
    const title = config.titleText || 'Vídeo Gerado';
    const audioPath = config.audioPath;
    
    return new Promise((resolve, reject) => {
      const ffmpegArgs = [
        // Background color video
        '-f', 'lavfi',
        '-i', 'color=c=0x1a1a2e:size=1920x1080:duration=30',
        
        // Add audio if exists
        ...(audioPath ? ['-i', audioPath] : []),
        
        // Add title text
        '-vf', `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${title.replace(/'/g, "\\'")}':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2`,
        
        // Video codec
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-pix_fmt', 'yuv420p',
        
        // Audio codec if audio exists
        ...(audioPath ? ['-c:a', 'aac', '-shortest'] : []),
        
        '-y',
        config.outputPath
      ];
      
      console.log(`🎬 FFmpeg simples: ${ffmpegArgs.length} argumentos`);
      
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      ffmpeg.on('close', async (code) => {
        if (code === 0) {
          const stats = await fs.stat(config.outputPath);
          console.log(`✅ Vídeo criado: ${Math.round(stats.size / 1024)}KB`);
          resolve({
            path: config.outputPath,
            duration: 30,
            resolution: '1920x1080',
            fileSize: stats.size,
            format: 'mp4'
          });
        } else {
          reject(new Error(`FFmpeg failed with code ${code}`));
        }
      });
      
      ffmpeg.on('error', reject);
    });
  }
  
  async generateSubtitles(script: string, audioPath: string, language: string): Promise<string> {
    console.log(`📝 Gerando legendas...`);
    
    const subtitlePath = audioPath.replace(/\.[^/.]+$/, '.srt');
    const sentences = script.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const timePerSentence = 5;
    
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