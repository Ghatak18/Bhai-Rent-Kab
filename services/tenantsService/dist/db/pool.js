"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.withTransaction = withTransaction;
const pg_1 = require("pg");
const env_1 = require("../config/env");
const logger_1 = require("../config/logger");
pg_1.types.setTypeParser(1082, (value) => value);
pg_1.types.setTypeParser(1700, (value) => parseFloat(value));
exports.pool = new pg_1.Pool({
    host: env_1.env.db.host,
    port: env_1.env.db.port,
    database: env_1.env.db.name,
    user: env_1.env.db.user,
    password: env_1.env.db.password,
    max: 10,
    idleTimeoutMillis: 30000,
});
exports.pool.on('error', (err) => {
    //console.error('Unexpected POSTGRES error:',err);
    logger_1.logger.error({ err }, 'Unexpected PostgreSQL pool error');
});
async function withTransaction(fn) {
    const client = await exports.pool.connect();
    try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
    }
    catch (err) {
        await client.query('ROLLBACK');
        throw err;
    }
    finally {
        client.release();
    }
}
