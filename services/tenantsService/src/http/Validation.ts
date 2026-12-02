import {z} from 'zod'
import { ValidationError } from '../domain/Errors.ts'

export function parse<S extends z.ZodType>(schema:S, data:unknown): z.output<S>{
    const result = schema.safeParse(data);
    if(!result.success){
        throw new ValidationError(
            result.error.issues.map((issue) =>({path:issue.path.join('.'),message:issue.message}))
        );

    }
    return result.data;
}