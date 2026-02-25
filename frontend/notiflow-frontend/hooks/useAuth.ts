import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '../lib/api/auth';
import { tokenManager } from '../lib/auth/token';
import { SignupCredentials } from '../types/notification';

interface User {
  email?: string;
  role: 'USER' | 'ADMIN';
}

export const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const authenticated = authApi.isAuthenticated();
    const userRole = authApi.getRole();
    
    if (authenticated && userRole) {
      setIsAuthenticated(true);
      setUser({ 
        role: userRole,
        email: userRole === 'ADMIN' ? 'admin@notiflow.com' : 'user@example.com'
      });
    } else {
      setIsAuthenticated(false);
      setUser(null);
    }
    
    setIsLoading(false);
  }, []);

  const signup = async (credentials: SignupCredentials) => {
    await authApi.signup(credentials);
  };

  const logout = () => {
    authApi.logout();
    setIsAuthenticated(false);
    setUser(null);
    router.push('/login');
  };

  return {
    isAuthenticated,
    isLoading,
    user,
    role: user?.role || null,
    signup,
    logout,
  };
};