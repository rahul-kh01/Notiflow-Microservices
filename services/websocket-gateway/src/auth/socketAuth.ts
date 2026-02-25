import { IncomingMessage } from 'http';
import { parse } from 'url';
import { verifyToken, AuthenticatedUser } from '../config/jwt';

export const authenticateSocket = (request: IncomingMessage): AuthenticatedUser | null => {
  try {
    const { query } = parse(request.url || '', true);
    const token = query.token as string;

    if (!token) {
      console.log('[WARN] WebSocket connection rejected: No token provided');
      return null;
    }

    const user = verifyToken(token);
    if (!user) {
      console.log('[WARN] WebSocket connection rejected: Invalid token');
      return null;
    }

    // Only USER role can connect to WebSocket
    if (user.role !== 'USER' || !user.userId) {
      console.log('[WARN] WebSocket connection rejected: Invalid role or missing userId');
      return null;
    }

    console.log(`[INFO] WebSocket authenticated for user: ${user.userId}`);
    return user;
  } catch (error) {
    console.error('[ERROR] Socket authentication error:', error);
    return null;
  }
};