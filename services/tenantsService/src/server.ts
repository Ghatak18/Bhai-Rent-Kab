import {env} from './config/env.js';
import {app} from './app.js';
import {pool} from './db/pool.js';

async function main(){
  await pool.query('SELECT 1')

  const server = app.listen(env.port||3001,()=>{
    console.log(`tenant service is listening on port ${env.port}`);
  });

  const shutdown = () =>{
    server.close(async ()=>{
      await pool.end();
      process.exit(0);
      });
  };
  process.on('SIGTERM',shutdown);
  process.on('SIGINT',shutdown);
}


main().catch((err)=>{
  console.error('failed to start:',err);
  process.exit(1)
})