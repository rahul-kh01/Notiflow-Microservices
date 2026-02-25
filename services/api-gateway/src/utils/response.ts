import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errorCode?: string;
}

export class ResponseUtil {
  static success<T>(res: Response, data?: T, message?: string, statusCode = 200): Response {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
    };
    return res.status(statusCode).json(response);
  }

  static error(res: Response, message: string, statusCode = 400, errorCode?: string): Response {
    const response: ApiResponse = {
      success: false,
      message,
      errorCode,
    };
    return res.status(statusCode).json(response);
  }

  static accepted(res: Response, message = 'Request accepted'): Response {
    return this.success(res, undefined, message, 202);
  }

  static unauthorized(res: Response, message = 'Unauthorized'): Response {
    return this.error(res, message, 401, 'UNAUTHORIZED');
  }

  static forbidden(res: Response, message = 'Forbidden'): Response {
    return this.error(res, message, 403, 'FORBIDDEN');
  }

  static notFound(res: Response, message = 'Resource not found'): Response {
    return this.error(res, message, 404, 'NOT_FOUND');
  }

  static tooManyRequests(res: Response, message = 'Too many requests'): Response {
    return this.error(res, message, 429, 'RATE_LIMIT_EXCEEDED');
  }

  static internalError(res: Response, message = 'Internal server error'): Response {
    return this.error(res, message, 500, 'INTERNAL_ERROR');
  }
}