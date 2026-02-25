import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env';
import { ResponseUtil } from '@/utils/response';

export interface AuthenticatedUser {
  userId?: string;
  role: 'USER' | 'ADMIN';
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export const authMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  console.log('[DEBUG] Auth middleware called for:', req.method, req.path);
  
  try {
    const authHeader = req.headers.authorization;
    console.log('[DEBUG] Auth header present:', !!authHeader);
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('[DEBUG] No valid auth header found');
      ResponseUtil.unauthorized(res, 'Access token required');
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    console.log('[DEBUG] Token extracted, length:', token.length);
    
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthenticatedUser;
    console.log('[DEBUG] Token decoded successfully, user:', decoded);
    req.user = decoded;
    
    next();
  } catch (error) {
    console.log('[DEBUG] Auth middleware error:', error);
    if (error instanceof jwt.JsonWebTokenError) {
      ResponseUtil.unauthorized(res, 'Invalid access token');
      return;
    }
    
    console.error('Auth middleware error:', error);
    ResponseUtil.internalError(res);
  }
};