import  express from 'express'
import  type {Request,Response,NextFunction} from 'express'
import { apiRouter } from './routes/Index.ts';
import { internalRouter } from './routes/Internal.ts';
import { AppError, NotFoundError } from './domain/Errors.ts';

export const app = express();
app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.use(apiRouter);
app.use('/internal', internalRouter);

// unknown route -> JSON 404 (goes through the error handler below)
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(new NotFoundError('Route', `${req.method} ${req.path}`));
});

// error handler goes last
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ code: err.code, message: err.message, details: err.details });
  }
  // malformed JSON and similar client errors raised by express itself
  const status = (err as { status?: number }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return res.status(status).json({ code: 'BAD_REQUEST', message: 'Malformed request' });
  }
  console.error(err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
});