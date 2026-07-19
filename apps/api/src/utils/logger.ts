import winston from 'winston';

const winstonLogger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'HH:mm:ss.SSS' }),
    winston.format.colorize(),
    winston.format.printf(({ timestamp, level, context, message, ...meta }) => {
      const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
      return `${timestamp} ${level} [${context}] ${message}${extra}`;
    }),
  ),
  transports: [new winston.transports.Console()],
});

export const logger = {
  error: (context: string, message: string, data?: unknown) =>
    winstonLogger.error(message, { context, ...((data as object) ?? {}) }),
  warn: (context: string, message: string, data?: unknown) =>
    winstonLogger.warn(message, { context, ...((data as object) ?? {}) }),
  info: (context: string, message: string, data?: unknown) =>
    winstonLogger.info(message, { context, ...((data as object) ?? {}) }),
  debug: (context: string, message: string, data?: unknown) =>
    winstonLogger.debug(message, { context, ...((data as object) ?? {}) }),
  trace: (context: string, message: string, data?: unknown) =>
    winstonLogger.log('silly', message, { context, ...((data as object) ?? {}) }),
};
