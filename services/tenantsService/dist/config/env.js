"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config({ quiet: true });
const required = (key) => {
    const value = process.env[key];
    if (!value)
        throw new Error(`Missing env var: ${key}`);
    return value;
};
const nodeEnv = process.env.NODE_ENV ?? 'development';
exports.env = {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    logLevel: process.env.LOG_LEVEL ?? 'info',
    port: Number(process.env.PORT) || 3001,
    db: {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT) || 5433,
        name: required('DB_NAME'),
        user: required('DB_USER'),
        password: required('DB_PASSWORD'),
    },
};
