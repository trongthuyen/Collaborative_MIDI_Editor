import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/connection';
import { usersTable } from '../db/schema';
import type { JwtPayload } from '../shared';
import { UnauthorizedError } from '../utils/errors';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export async function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;

    // Make sure the user hasn't been deleted since the token was issued
    const [row] = await db
      .select({ userId: usersTable.userId })
      .from(usersTable)
      .where(eq(usersTable.userId, payload.sub));

    if (!row) {
      throw new UnauthorizedError('User no longer exists');
    }

    req.user = payload;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next();
    }

    const payload = jwt.verify(authHeader.slice(7), JWT_SECRET) as JwtPayload;
    const [row] = await db
      .select({ userId: usersTable.userId })
      .from(usersTable)
      .where(eq(usersTable.userId, payload.sub));

    if (row) req.user = payload;
    next();
  } catch {
    next();
  }
}
