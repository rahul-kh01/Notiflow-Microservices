import WebSocket from 'ws';
import { createServer } from 'http';
import { IncomingMessage } from 'http';
import { env } from './config/env';
import { authenticateSocket } from './auth/socketAuth';
import { connectionManager, AuthenticatedSocket } from './connections/connectionManager';
import { redisSubscriber } from './redis/subscriber';
import { redisConfig } from './config/redis';

interface VerifyClientInfo {
  origin: string;
  secure: boolean;
  req: IncomingMessage;
}

class WebSocketServer {
  private server = createServer();
  private wss: WebSocket.Server;

  constructor() {
    this.wss = new WebSocket.Server({
      server: this.server,
      verifyClient: (info: VerifyClientInfo) => {
        const user = authenticateSocket(info.req);
        if (user) {
          // Store user info for later use
          (info.req as any).user = user;
          return true;
        }
        return false;
      },
    });

    this.setupWebSocketHandlers();
  }

  private setupWebSocketHandlers(): void {
    this.wss.on('connection', (socket: WebSocket, request) => {
      const user = (request as any).user;
      const authenticatedSocket = socket as AuthenticatedSocket;
      authenticatedSocket.userId = user.userId;

      // Add to connection manager
      connectionManager.addConnection(user.userId, authenticatedSocket);

      // Handle socket events
      socket.on('close', () => {
        connectionManager.removeConnection(user.userId, authenticatedSocket);
      });

      socket.on('error', (error) => {
        console.error(`[ERROR] WebSocket error for user ${user.userId}:`, error);
        connectionManager.removeConnection(user.userId, authenticatedSocket);
      });

      // Send welcome message
      socket.send(JSON.stringify({
        type: 'connected',
        message: 'WebSocket connection established',
      }));
    });
  }

  async start(): Promise<void> {
    try {
      // Start Redis subscriber
      await redisSubscriber.start();

      // Start HTTP server
      this.server.listen(env.WS_PORT, () => {
        console.log(`[INFO] WebSocket Gateway running on port ${env.WS_PORT}`);
        console.log(`[INFO] WebSocket URL: ws://localhost:${env.WS_PORT}?token=YOUR_JWT_TOKEN`);
      });
    } catch (error) {
      console.error('[ERROR] Failed to start WebSocket server:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    console.log('[INFO] Shutting down WebSocket Gateway...');

    try {
      // Stop Redis subscriber
      await redisSubscriber.stop();
      
      // Close all WebSocket connections
      this.wss.clients.forEach((socket) => {
        socket.terminate();
      });

      // Close WebSocket server
      this.wss.close();

      // Close HTTP server
      this.server.close();

      // Disconnect Redis
      await redisConfig.disconnect();

      console.log('[INFO] WebSocket Gateway shutdown completed');
    } catch (error) {
      console.error('[ERROR] Error during shutdown:', error);
    }
  }

  setupGracefulShutdown(): void {
    const gracefulShutdown = (signal: string) => {
      console.log(`[INFO] ${signal} received. Initiating graceful shutdown...`);
      this.stop().then(() => {
        process.exit(0);
      }).catch(() => {
        process.exit(1);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  }
}

export const webSocketServer = new WebSocketServer();