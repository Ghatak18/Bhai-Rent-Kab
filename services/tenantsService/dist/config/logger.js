"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.SERVICE_NAME = void 0;
const pino_1 = __importDefault(require("pino"));
const env_1 = require("./env");
exports.SERVICE_NAME = 'tenant-service';
const options = {
    level: env_1.env.nodeEnv === 'test' ? 'silent' : env_1.env.logLevel,
    base: { service: exports.SERVICE_NAME },
    timestamp: pino_1.default.stdTimeFunctions.isoTime,
    // belt and braces: never let credentials reach the logs
    redact: { paths: ['req.headers.authorization', 'req.headers.cookie', '*.password'], censor: '[redacted]' },
};
exports.logger = env_1.env.nodeEnv === 'development'
    ? (0, pino_1.default)({
        ...options,
        transport: {
            target: 'pino-pretty',
            options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname,service' },
        },
    })
    : (0, pino_1.default)({
        ...options,
        formatters: { level: (label) => ({ level: label }) },
    });
