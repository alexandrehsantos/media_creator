import { Injectable } from '@nestjs/common';
import { FFmpegAdapter, VideoConfig, VideoResult } from '../../application/use-cases/render-video.use-case';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import * as path from 'path';

@Injectable()
export class FFmpegVideoAdapter implements FFmpegAdapter {
  
  async createVideo(config: VideoConfig): Promise<VideoResult> {
    console.log(`🎬 Criando vídeo SIMPLES: ${config.outputPath}`);
    
    const outputDir = path.dirname(config.outputPath);
    await fs.mkdir(outputDir, { recursive: true });
    
    // Use the simple FFmpeg command that works
    return new Promise((resolve, reject) => {
      const ffmpegArgs = [
        '-f', 'lavfi',
        '-i', 'color=c=blue:size=1920x1080:duration=30',
        '-vf', `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${(config.titleText || 'Video Gerado').replace(/'/g, "\\'")}':fontcolor=white:fontsize=72:x=(w-text_w)/2:y=(h-text_h)/2`,
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-pix_fmt', 'yuv420p',
        '-y',
        config.outputPath
      ];
      
      console.log(`🎬 FFmpeg: ffmpeg ${ffmpegArgs.join(' ')}`);
      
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
    console.log(`📝 Gerando legendas SRT...`);
    
    const subtitlePath = audioPath ? 
      audioPath.replace(/\.[^/.]+$/, '.srt') : 
      './storage/temp/subtitles.srt';
    
    // Create SRT content from script
    const sentences = script.split(/[.!?]+/)
      .filter(s => s.trim().length > 0)
      .map(s => s.trim());
    
    const timePerSentence = Math.max(2, Math.min(8, 40 / sentences.length)); // 2-8 seconds per sentence
    
    let srtContent = '';
    sentences.forEach((sentence, index) => {
      const startTime = this.formatSRTTime(index * timePerSentence);
      const endTime = this.formatSRTTime((index + 1) * timePerSentence);
      
      srtContent += `${index + 1}\n`;
      srtContent += `${startTime} --> ${endTime}\n`;
      srtContent += `${sentence}\n\n`;
    });
    
    // Ensure subtitle directory exists
    const subtitleDir = path.dirname(subtitlePath);
    await fs.mkdir(subtitleDir, { recursive: true });
    
    await fs.writeFile(subtitlePath, srtContent, 'utf8');
    
    console.log(`✅ Legendas SRT criadas: ${subtitlePath} (${sentences.length} segmentos)`);
    
    return subtitlePath;
  }
  
  private async getAudioDuration(audioPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      const ffprobe = spawn('ffprobe', [
        '-v', 'quiet',
        '-show_entries', 'format=duration',
        '-of', 'csv=p=0',
        audioPath
      ]);
      
      let output = '';
      ffprobe.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      ffprobe.on('close', (code) => {
        if (code === 0) {
          const duration = parseFloat(output.trim());
          resolve(duration || 60);
        } else {
          reject(new Error(`FFprobe failed with code ${code}`));
        }
      });
      
      ffprobe.on('error', reject);
    });
  }
  
  private async createBackgroundImages(duration: number): Promise<string[]> {
    console.log(`🎨 Criando imagens de fundo com transições...`);
    
    const tempDir = './storage/temp/backgrounds';
    await fs.mkdir(tempDir, { recursive: true });
    
    const images: string[] = [];
    const colors = [
      '#1a1a2e,#16213e,#0f3460', // Azul gradiente
      '#0f0f0f,#1a1a1a,#2d2d2d', // Cinza gradiente  
      '#1e3c72,#2a5298,#3b82f6', // Azul profissional
      '#667eea,#764ba2,#8b5cf6'  // Roxo gradiente
    ];
    
    // Create 4 background images with gradients
    for (let i = 0; i < 4; i++) {
      const imagePath = path.join(tempDir, `bg_${i}.png`);
      await this.createGradientImage(imagePath, colors[i], 1920, 1080);
      images.push(imagePath);
    }
    
    return images;
  }
  
  private async createGradientImage(imagePath: string, colors: string, width: number, height: number): Promise<void> {
    const colorArray = colors.split(',');
    
    return new Promise((resolve, reject) => {
      // Create gradient background using FFmpeg
      const ffmpeg = spawn('ffmpeg', [
        '-f', 'lavfi',
        '-i', `color=${colorArray[0]}:size=${width}x${height}:duration=1`,
        '-vf', `drawbox=c=${colorArray[1]}:t=fill:w=${width}:h=${height/3}:y=${height/3}:enable='gte(t,0)'`,
        '-frames:v', '1',
        '-y', // Overwrite output file
        imagePath
      ]);
      
      ffmpeg.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg background creation failed with code ${code}`));
        }
      });
      
      ffmpeg.on('error', reject);
    });
  }
  
  private async renderVideoWithFFmpeg(config: any): Promise<VideoResult> {
    console.log(`🎬 Renderizando vídeo COM CONTEÚDO REAL...`);
    
    const audioDuration = config.duration || 30;
    const title = config.titleText || 'Vídeo Gerado';
    
    return new Promise((resolve, reject) => {
      const ffmpegArgs = [
        // Background: solid color for the duration of audio
        '-f', 'lavfi',
        '-i', `color=c=0x1a1a2e:size=1920x1080:duration=${audioDuration}`,
        
        // Add audio if available
        ...(config.audioPath ? ['-i', config.audioPath] : []),
        
        // Video filters: add title text + subtitles
        '-vf', [
          // Main title at top
          `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${title.replace(/'/g, "\\'")}':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=50`,
          // Subtitle file (if exists)
          ...(config.subtitlePath ? [`subtitles=${config.subtitlePath}:force_style='Fontsize=24,PrimaryColour=&Hffffff,BackColour=&H80000000,Outline=2'`] : [])
        ].join(','),
        
        // Output settings
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '23',
        '-pix_fmt', 'yuv420p',
        
        // Audio settings (if audio exists)
        ...(config.audioPath ? [
          '-c:a', 'aac',
          '-b:a', '128k',
          '-shortest' // End when shortest input ends
        ] : ['-t', audioDuration.toString()]),
        
        '-y',
        config.outputPath
      ];
      
      console.log(`🎬 FFmpeg COM CONTEÚDO: ffmpeg ${ffmpegArgs.join(' ')}`);
      
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      let stderr = '';
      
      ffmpeg.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      ffmpeg.on('close', async (code) => {
        console.log(`🎬 FFmpeg terminou com código ${code}`);
        
        if (code === 0) {
          try {
            const stats = await fs.stat(config.outputPath);
            console.log(`✅ Vídeo COM CONTEÚDO criado: ${stats.size} bytes, ${audioDuration}s`);
            resolve({
              path: config.outputPath,
              duration: audioDuration,
              resolution: '1920x1080',
              fileSize: stats.size,
              format: 'mp4'
            });
          } catch (error) {
            reject(new Error(`Error reading output file: ${error.message}`));
          }
        } else {
          console.error(`❌ FFmpeg stderr: ${stderr.slice(-1000)}`);
          reject(new Error(`FFmpeg failed with code ${code}`));
        }
      });
      
      ffmpeg.on('error', (error) => {
        reject(new Error(`FFmpeg spawn error: ${error.message}`));
      });
    });
  }
  
  private buildVideoFilterComplex(config: any): string {
    // Create smooth transitions between background images with fade effects
    return [
      // Scale and fade transitions
      '[0:v]scale=1920:1080,fade=in:0:30,fade=out:90:30[v0]',
      '[1:v]scale=1920:1080,fade=in:0:30,fade=out:90:30[v1]', 
      '[2:v]scale=1920:1080,fade=in:0:30,fade=out:90:30[v2]',
      '[3:v]scale=1920:1080,fade=in:0:30,fade=out:90:30[v3]',
      
      // Concatenate with crossfade transitions
      '[v0][v1]xfade=transition=fade:duration=1:offset=3[vf1]',
      '[vf1][v2]xfade=transition=fade:duration=1:offset=7[vf2]',
      '[vf2][v3]xfade=transition=fade:duration=1:offset=11[vf3]',
      
      // Add title text overlay
      `[vf3]drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${(config.titleText || 'Vídeo Gerado').replace(/'/g, "\\'")}':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=100:enable='between(t,0,5)'[video]`
    ].join(';');
  }
  
  private async cleanupTempFiles(backgroundImages: string[], subtitlePath: string): Promise<void> {
    try {
      // Clean up background images
      for (const image of backgroundImages) {
        await fs.unlink(image).catch(() => {});
      }
      
      // Clean up temp directory
      const tempDir = path.dirname(backgroundImages[0]);
      await fs.rmdir(tempDir).catch(() => {});
      
      console.log('🧹 Arquivos temporários limpos');
    } catch (error) {
      console.warn('⚠️ Erro ao limpar arquivos temporários:', error.message);
    }
  }
  
  private formatSRTTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const milliseconds = Math.floor((seconds % 1) * 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${milliseconds.toString().padStart(3, '0')}`;
  }
}