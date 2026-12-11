import {Pool,types} from 'pg'
import type { QueryResult,QueryResultRow } from 'pg';
import {env} from '../config/env'
import {logger} from '../config/logger'

types.setTypeParser(1082,(value:string) => value)
types.setTypeParser(1700,(value:string) => parseFloat(value));




export const pool = new Pool({
    host: env.db.host,
    port: env.db.port,
    database: env.db.name,
    user: env.db.user,
    password: env.db.password,
    max:10,
    idleTimeoutMillis: 30000,
});



pool.on('error',(err)=>{
    //console.error('Unexpected POSTGRES error:',err);
    logger.error({err}, 'Unexpected PostgreSQL pool error');
});

export interface Queryable{
    query<R extends QueryResultRow = any>(
        text: string,
        values?: unknown[]
    ): Promise<QueryResult<R>>;
}

export async function withTransaction<T>(fn:(tx:Queryable) => Promise<T>):Promise<T>{
    const client = await pool.connect();
    try{
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
    } catch(err){
        await client.query('ROLLBACK');
        throw err;
    } finally{
        client.release();
    }
}