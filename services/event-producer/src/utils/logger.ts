interface LogContext {
  eventId?: string;
  userId?: string;
  topic?: string;
  [key: string]: any;
}

class Logger {
  private log(level: string, message: string, context?: LogContext): void {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...context,
    };
    console.log(JSON.stringify(logEntry));
  }

  info(message: string, context?: LogContext): void {
    this.log('INFO', message, context);
  }

  error(message: string, error?: any, context?: LogContext): void {
    this.log('ERROR', message, {
      ...context,
      error: error?.message || error,
      stack: error?.stack,
    });
  }

  warn(message: string, context?: LogContext): void {
    this.log('WARN', message, context);
  }
}

export const logger = new Logger();