import 'dotenv/config'

const required = (key:string):string =>{
    const value = process.env[key];
    if(!value) throw new Error(`Missing env var: ${key}`);
    return value;
}

export const env = {
    port: Number(process.env.PORT)||3001,
    db:{
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT)|| 5433,
        name:String(required('DB_NAME')),
        user:String(required('DB_USER')),
        passwrod:String(required('DB_PASSWORD'),)
    },
};