import { config } from '../config';
import { tokenManager } from '../auth/token';
import { LoginCredentials, SignupCredentials, LoginResponse, ApiResponse } from '../../types/notification';

export const authApi = {
  async signup(credentials: SignupCredentials): Promise<void> {
    const response = await fetch(`${config.API_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    const data: ApiResponse = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Signup failed');
    }
  },

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await fetch(`${config.API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    const data: ApiResponse<LoginResponse> = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Login failed');
    }

    return data.data!;
  },

  logout(): void {
    tokenManager.remove();
  },

  isAuthenticated(): boolean {
    return tokenManager.isValid();
  },

  getRole(): 'USER' | 'ADMIN' | null {
    return tokenManager.getRole();
  },
};