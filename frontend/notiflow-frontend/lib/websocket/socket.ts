import { config } from '../config';
import { tokenManager } from '../auth/token';
import { Notification } from '../../types/notification';

type MessageHandler = (notification: Notification) => void;

class WebSocketClient {
  private ws: WebSocket | null = null;
  private messageHandler: MessageHandler | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(onMessage: MessageHandler): void {
    const token = tokenManager.get();
    if (!token) {
      console.error('[WS] No token available for WebSocket connection');
      return;
    }

    // Check if user role is USER (only USER can connect to WebSocket)
    const role = tokenManager.getRole();
    if (role !== 'USER') {
      console.log('[WS] WebSocket connection not available for non-USER roles');
      return;
    }

    this.messageHandler = onMessage;
    this.ws = new WebSocket(`${config.WS_URL}?token=${token}`);

    this.ws.onopen = () => {
      console.log('[WS] Connected');
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        if (message.type === 'notification' && message.data) {
          this.messageHandler?.(message.data);
        }
      } catch (error) {
        console.error('[WS] Failed to parse message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('[WS] Disconnected');
      this.attemptReconnect();
    };

    this.ws.onerror = (error) => {
      console.error('[WS] Connection error - WebSocket service may be unavailable');
    };
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[WS] Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    console.log(`[WS] Reconnecting... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      if (this.messageHandler) {
        this.connect(this.messageHandler);
      }
    }, this.reconnectDelay * this.reconnectAttempts);
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.messageHandler = null;
    this.reconnectAttempts = 0;
  }
}

export const webSocketClient = new WebSocketClient();