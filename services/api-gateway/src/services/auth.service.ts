import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { env } from '@/config/env';
import { User } from '@/models/user.model';
import { AuthenticatedUser } from '@/middlewares/auth.middleware';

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

class AuthService {
  async signup(credentials: SignupCredentials): Promise<void> {
    const { email, password } = credentials;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('User already exists');
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create user
    await User.create({
      email,
      password: hashedPassword,
      role: 'USER',
    });
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse | null> {
    const { email, password } = credentials;
    
    // STEP 1: Check ADMIN credentials
    if (email === env.ADMIN_EMAIL && password === env.ADMIN_PASSWORD) {
      const adminPayload: AuthenticatedUser = {
        role: 'ADMIN',
      };
      
      const accessToken = jwt.sign(adminPayload, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES_IN,
      });
      
      return {
        accessToken,
        expiresIn: env.JWT_EXPIRES_IN,
        admin: { role: 'ADMIN' },
      };
    }
    
    // STEP 2: Check USER credentials
    const user = await User.findOne({ email });
    if (!user) {
      return null;
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return null;
    }
    
    const userPayload: AuthenticatedUser = {
      userId: user._id.toString(),
      role: 'USER',
    };
    
    const accessToken = jwt.sign(userPayload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    });
    
    return {
      accessToken,
      expiresIn: env.JWT_EXPIRES_IN,
      user: {
        userId: user._id.toString(),
        role: 'USER',
      },
    };
  }
}

export const authService = new AuthService();