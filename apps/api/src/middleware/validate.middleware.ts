import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../utils/errors';
import { NOTE_COLOR_DEFAULT } from '../constants';

export function validate(schema: z.ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
      throw new ValidationError(message);
    }
    req.body = result.data;
    next();
  };
}

// Shared validation schemas
export const createNoteSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(2000).default(''),
  track: z.number().int().min(1).max(8),
  time: z.number().min(0).max(300),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default(NOTE_COLOR_DEFAULT),
});

export const updateNoteSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  track: z.number().int().min(1).max(8).optional(),
  time: z.number().min(0).max(300).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

export const createSongSchema = z.object({
  title: z.string().min(1).max(255),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  displayName: z.string().min(1).max(255),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  twoFactorCode: z.string().optional(),
});
