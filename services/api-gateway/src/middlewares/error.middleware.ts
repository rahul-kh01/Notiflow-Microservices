import { Request, Response, NextFunction } from 'express';
import { ResponseUtil } from '@/utils/response';

export interface AppError extends Error {
  statusCode?: number;
  errorCode?: string;
}

export const errorMiddleware = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query,
  });

  // Handle specific error types
  if (error.name === 'ValidationError') {
    ResponseUtil.error(res, error.message, 400, 'VALIDATION_ERROR');
    return;
  }

  if (error.name === 'UnauthorizedError') {
    ResponseUtil.unauthorized(res, error.message);
    return;
  }

  // Default to 500 server error
  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : error.message;
  
  ResponseUtil.error(res, message, statusCode, error.errorCode);
};

// Async error wrapper to catch async errors
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};