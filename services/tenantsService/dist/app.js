"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const index_1 = require("./routes/index");
const internal_1 = require("./routes/internal");
const errors_1 = require("./domain/errors");
const requestlogger_1 = require("./http/requestlogger");
const pool_1 = require("./db/pool");
exports.app = (0, express_1.default)();
exports.app.disable('x-powered-by');
exports.app.use(requestlogger_1.requestLogger);
exports.app.use(express_1.default.json());
exports.app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});
exports.app.get('/ready', async (_req, res) => {
    try {
        await pool_1.pool.query('SELECT 1');
        res.json({ status: 'ready' });
    }
    catch {
        res.status(503).json({ status: 'unavailable' });
    }
});
exports.app.use(index_1.apiRouter);
exports.app.use('/internal', internal_1.internalRouter);
// unknown route -> JSON 404 (goes through the error handler below)
exports.app.use((req, _res, next) => {
    next(new errors_1.NotFoundError('Route', `${req.method} ${req.path}`));
});
// error handler goes last
exports.app.use((err, req, res, _next) => {
    if (err instanceof errors_1.AppError) {
        return res
            .status(err.statusCode)
            .json({ code: err.code, message: err.message, details: err.details, requestId: req.id });
    }
    // malformed JSON and similar client errors raised by express itself
    const status = err.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
        return res.status(status).json({ code: 'BAD_REQUEST', message: 'Malformed request', requestId: req.id });
    }
    req.log.error({ err }, 'Unhandled error');
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error', requestId: req.id });
});
