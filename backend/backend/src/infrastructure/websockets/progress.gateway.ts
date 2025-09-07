import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';

export interface JobProgressEvent {
  jobId: string;
  status: string;
  currentStep: string;
  completedSteps: string[];
  progress: number;
  message?: string;
  error?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
@Injectable()
export class ProgressGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedClients = new Set<string>();

  handleConnection(client: Socket) {
    this.connectedClients.add(client.id);
    console.log(`📡 Cliente WebSocket conectado: ${client.id}`);
    console.log(`📊 Total de clientes conectados: ${this.connectedClients.size}`);
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id);
    console.log(`📡 Cliente WebSocket desconectado: ${client.id}`);
    console.log(`📊 Total de clientes conectados: ${this.connectedClients.size}`);
  }

  emitJobProgress(event: JobProgressEvent) {
    console.log(`🚀 Enviando progresso do job ${event.jobId}: ${event.currentStep} (${event.progress}%)`);
    this.server.emit('job-progress', event);
  }

  emitJobCompleted(jobId: string, videoPath?: string) {
    console.log(`✅ Job ${jobId} completo, enviando notificação`);
    this.server.emit('job-completed', { jobId, videoPath });
  }

  emitJobFailed(jobId: string, error: string) {
    console.log(`❌ Job ${jobId} falhou, enviando notificação: ${error}`);
    this.server.emit('job-failed', { jobId, error });
  }

  getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }
}