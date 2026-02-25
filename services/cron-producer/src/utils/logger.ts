export class Logger {
  private log(level: string, message: string, error?: any, context?: Record<string, any>): void {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      service: 'cron-producer',
      ...(context && { context }),
      ...(error && { error: error.message || error }),
    };
    
    console.log(JSON.stringify(logEntry));
  }

  info(message: string, context?: Record<string, any>): void {
    this.log('INFO', message, undefined, context);
  }

  error(message: string, error?: any, context?: Record<string, any>): void {
    this.log('ERROR', message, error, context);
  }

  warn(message: string, context?: Record<string, any>): void {
    this.log('WARN', message, undefined, context);
  }
}

export const logger = new Logger();