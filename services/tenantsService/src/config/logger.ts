import pino from 'pino'
import {env} from './env'

export const SERVICE_NAME = 'tenant-service';

const options: pino.LoggerOptions = {
  level: env.nodeEnv === 'test' ? 'silent' : env.logLevel,
  base: { service: SERVICE_NAME },
  timestamp: pino.stdTimeFunctions.isoTime,
  // belt and braces: never let credentials reach the logs
  redact: { paths: ['req.headers.authorization', 'req.headers.cookie', '*.password'], censor: '[redacted]' },
};

export const logger =
  env.nodeEnv === 'development'
    ? pino({
        ...options,
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname,service' },
        },
      })
    : pino({
        ...options,
        formatters: { level: (label) => ({ level: label }) },
      });