"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("./config/env");
const app_1 = require("./app");
const pool_1 = require("./db/pool");
const logger_1 = require("./config/logger");
async function main() {
    await pool_1.pool.query('SELECT 1');
    const server = app_1.app.listen(env_1.env.port || 3001, () => {
        console.log(`tenant service is listening on port ${env_1.env.port}`);
    });
    let shuttingDown = false;
    const shutdown = (signal) => {
        if (shuttingDown)
            return;
        shuttingDown = true;
        logger_1.logger.info({ signal }, 'shutting down');
        // if connections never drain, give up after 10 seconds
        setTimeout(() => {
            logger_1.logger.error('forced exit: shutdown timed out');
            process.exit(1);
        }, 10_000).unref();
        server.close(async () => {
            await pool_1.pool.end();
            logger_1.logger.info('shutdown complete');
            process.exit(0);
        });
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
}
process.on('unhandledRejection', (reason) => {
    logger_1.logger.fatal({ err: reason }, 'unhandled promise rejection');
    process.exit(1);
});
main().catch((err) => {
    logger_1.logger.fatal({ err }, 'failed to start');
    process.exit(1);
});
