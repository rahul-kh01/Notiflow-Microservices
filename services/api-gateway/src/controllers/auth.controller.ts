import { Request, Response } from 'express';
import Joi from 'joi';
import { authService } from '@/services/auth.service';
import { ResponseUtil } from '@/utils/response';
import { asyncHandler } from '@/middlewares/error.middleware';

const signupSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

class AuthController {
  signup = asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = signupSchema.validate(req.body);
    
    if (error) {
      return ResponseUtil.error(res, error.details[0].message, 400, 'VALIDATION_ERROR');
    }

    try {
      await authService.signup(value);
      return ResponseUtil.success(res, null, 'User registered successfully');
    } catch (err: any) {
      if (err.message === 'User already exists') {
        return ResponseUtil.error(res, 'User already exists', 409, 'USER_EXISTS');
      }
      throw err;
    }
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = loginSchema.validate(req.body);
    
    if (error) {
      return ResponseUtil.error(res, error.details[0].message, 400, 'VALIDATION_ERROR');
    }

    const result = await authService.login(value);
    
    if (!result) {
      return ResponseUtil.unauthorized(res, 'Invalid credentials');
    }

    return ResponseUtil.success(res, result, 'Login successful');
  });
}

export const authController = new AuthController();