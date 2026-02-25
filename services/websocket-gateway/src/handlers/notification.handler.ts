import { connectionManager } from '../connections/connectionManager';

export interface NotificationPayload {
  id: string;
  userId: string;
  type: string;
  payload: Record<string, any>;
  createdAt: string;
}

class NotificationHandler {
  handleNotification(userId: string, notification: NotificationPayload): void {
    const userSockets = connectionManager.getConnections(userId);
    
    if (!userSockets || userSockets.size === 0) {
      console.log(`[INFO] No active connections for user ${userId}, notification skipped`);
      return;
    }

    const message = JSON.stringify({
      type: 'notification',
      data: notification,
    });

    let successCount = 0;
    let failureCount = 0;

    // Send to all active sockets for this user
    userSockets.forEach((socket) => {
      try {
        if (socket.readyState === socket.OPEN) {
          socket.send(message);
          successCount++;
        } else {
          // Remove dead socket
          connectionManager.removeConnection(userId, socket);
          failureCount++;
        }
      } catch (error) {
        console.error(`[ERROR] Failed to send notification to user ${userId}:`, error);
        connectionManager.removeConnection(userId, socket);
        failureCount++;
      }
    });

    console.log(`[INFO] Notification sent to user ${userId}: ${successCount} success, ${failureCount} failed`);
  }
}

export const notificationHandler = new NotificationHandler();