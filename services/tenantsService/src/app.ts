import  express from 'express'
import  type {Request,Response,NextFunction} from 'express'
import { apiRouter } from './routes/index';
import { internalRouter } from './routes/internal';
import { AppError, NotFoundError } from './domain/errors';
import { requestLogger } from './http/requestlogger';
import { pool } from './db/pool';


export const app = express();
app.disable('x-powered-by');
app.use(requestLogger);
app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.get('/ready', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});


app.use(apiRouter);
app.use('/internal', internalRouter);



// unknown route -> JSON 404 (goes through the error handler below)
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(new NotFoundError('Route', `${req.method} ${req.path}`));
});

// error handler goes last
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res
      .status(err.statusCode)
      .json({ code: err.code, message: err.message, details: err.details, requestId: req.id });
  }
  // malformed JSON and similar client errors raised by express itself
  const status = (err as { status?: number }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return res.status(status).json({ code: 'BAD_REQUEST', message: 'Malformed request', requestId: req.id });
  }
  req.log.error({ err }, 'Unhandled error');
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error', requestId: req.id });
});