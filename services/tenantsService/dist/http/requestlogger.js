"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = void 0;
const node_crypto_1 = require("node:crypto");
const pino_http_1 = require("pino-http");
const logger_1 = require("../config/logger");
const SAFE_ID = /^[A-Za-z0-9._-]{1,100}$/;
/**
 * Logs one line per request and gives every request an id.
 * An incoming x-request-id (from the gateway) is reused so one request can be followed
 * across services; otherwise a new one is generated. The id is echoed in the response header.
 */
exports.requestLogger = (0, pino_http_1.pinoHttp)({
    logger: logger_1.logger,
    genReqId: (req, res) => {
        const incoming = req.headers['x-request-id'];
        const id = typeof incoming === 'string' && SAFE_ID.test(incoming) ? incoming : (0, node_crypto_1.randomUUID)();
        res.setHeader('x-request-id', id);
        return id;
    },
    autoLogging: { ignore: (req) => req.url === '/health' || req.url === '/ready' },
    customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500)
            return 'error';
        if (res.statusCode >= 400)
            return 'warn';
        return 'info';
    },
    // keep log lines small and free of personal data: no headers, no bodies
    serializers: {
        req: (req) => ({ id: req.id, method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
    },
});
