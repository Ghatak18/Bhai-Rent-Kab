import {env} from './config/env';
import {app} from './app';
import {pool} from './db/pool';
import { logger } from './config/logger';

async function main(){
  await pool.query('SELECT 1')

  const server = app.listen(env.port||3001,()=>{
    console.log(`tenant service is listening on port ${env.port}`);
  });
    let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'shutting down');

    // if connections never drain, give up after 10 seconds
    setTimeout(() => {
      logger.error('forced exit: shutdown timed out');
      process.exit(1);
    }, 10_000).unref();

    server.close(async () => {
      await pool.end();
      logger.info('shutdown complete');
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'unhandled promise rejection');
  process.exit(1);
});

main().catch((err) => {
  logger.fatal({ err }, 'failed to start');
  process.exit(1);
});