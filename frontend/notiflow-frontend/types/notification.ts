export interface Notification {
  id: string;
  type: string;
  payload: Record<string, any>;
  status: 'UNREAD' | 'READ';
  createdAt: string;
}

export interface NotificationListResponse {
  data: Notification[];
  page: number;
  limit: number;
  total: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: string;
  user?: {
    userId: string;
    role: 'USER';
  };
  admin?: {
    role: 'ADMIN';
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface DecodedToken {
  userId?: string;
  role: 'USER' | 'ADMIN';
  iat: number;
  exp: number;
}