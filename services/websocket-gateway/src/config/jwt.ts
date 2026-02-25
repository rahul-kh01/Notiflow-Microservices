import jwt from 'jsonwebtoken';
import { env } from './env';

export interface AuthenticatedUser {
  userId?: string;
  role: 'USER' | 'ADMIN';
}

export const verifyToken = (token: string): AuthenticatedUser | null => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthenticatedUser;
    return decoded;
  } catch (error) {
    return null;
  }
};