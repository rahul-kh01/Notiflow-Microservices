import { DecodedToken } from '../../types/notification';

const TOKEN_KEY = 'notiflow_token';

export const tokenManager = {
  get(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  },

  set(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TOKEN_KEY, token);
  },

  remove(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
  },

  decode(): DecodedToken | null {
    const token = this.get();
    if (!token) return null;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload as DecodedToken;
    } catch {
      return null;
    }
  },

  isValid(): boolean {
    const decoded = this.decode();
    if (!decoded) return false;
    return decoded.exp * 1000 > Date.now();
  },

  getRole(): 'USER' | 'ADMIN' | null {
    const decoded = this.decode();
    return decoded?.role || null;
  },

  getUserId(): string | null {
    const decoded = this.decode();
    return decoded?.userId || null;
  },
};