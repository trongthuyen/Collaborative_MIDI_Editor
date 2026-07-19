import dotenv from 'dotenv';
dotenv.config();
import { createServer } from 'node:http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { songRouter } from './routes/song.routes';
import { noteRouter } from './routes/note.routes';
import { authRouter } from './routes/auth.routes';
import { errorHandler } from './middleware/error-handler.middleware';
import { csrfProtection } from './middleware/csrf.middleware';
import { WebSocketService } from './websocket/websocket.service';
import { RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS } from './shared';
import { logger } from './utils/logger';

const app = express();
const httpServer = createServer(app);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use(
  rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests, please try again later.',
    },
  }),
);

app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  return csrfProtection(req, res, next);
});

app.use('/api/auth', authRouter);
app.use('/api/songs', songRouter);
app.use('/api/notes', noteRouter);

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    data: { status: 'healthy' },
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

const wsService = WebSocketService.getInstance();
wsService.initialize(httpServer);

const PORT = Number(process.env.PORT) || 4000;
httpServer.listen(PORT, () => {
  logger.info('Server', `Running on http://localhost:${PORT}`);
  logger.info('Server', 'WebSocket ready');
});

export { app, httpServer };
