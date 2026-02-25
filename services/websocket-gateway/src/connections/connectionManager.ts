import WebSocket from 'ws';

export interface AuthenticatedSocket extends WebSocket {
  userId: string;
}

class ConnectionManager {
  private connections: Map<string, Set<AuthenticatedSocket>> = new Map();

  addConnection(userId: string, socket: AuthenticatedSocket): void {
    if (!this.connections.has(userId)) {
      this.connections.set(userId, new Set());
    }
    
    this.connections.get(userId)!.add(socket);
    console.log(`[INFO] User ${userId} connected. Total connections: ${this.connections.get(userId)!.size}`);
  }

  removeConnection(userId: string, socket: AuthenticatedSocket): void {
    const userSockets = this.connections.get(userId);
    if (userSockets) {
      userSockets.delete(socket);
      
      if (userSockets.size === 0) {
        this.connections.delete(userId);
        console.log(`[INFO] User ${userId} fully disconnected`);
      } else {
        console.log(`[INFO] User ${userId} disconnected. Remaining connections: ${userSockets.size}`);
      }
    }
  }

  getConnections(userId: string): Set<AuthenticatedSocket> | undefined {
    return this.connections.get(userId);
  }

  getTotalConnections(): number {
    let total = 0;
    for (const sockets of this.connections.values()) {
      total += sockets.size;
    }
    return total;
  }

  getConnectedUsers(): number {
    return this.connections.size;
  }
}

export const connectionManager = new ConnectionManager();