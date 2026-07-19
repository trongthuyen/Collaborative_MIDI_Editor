import { Request, Response, NextFunction } from 'express';

export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',');

  if (!origin || !allowedOrigins.includes(origin)) {
    res.status(403).json({
      success: false,
      error: 'CSRF validation failed: invalid origin',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  next();
}
