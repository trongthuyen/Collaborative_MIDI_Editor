import type { AuthenticatedUser } from '../types';

interface JwtPayload extends AuthenticatedUser {
  exp: number;
  iat: number;
  name?: string;
}

function parsePayload(token: string): JwtPayload | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(normalized)) as JwtPayload;
  } catch {
    return null;
  }
}

export function decodeAccessToken(token: string): AuthenticatedUser | null {
  const parsed = parsePayload(token);
  if (!parsed?.sub || !parsed?.email) return null;
  return {
    sub: parsed.sub,
    email: parsed.email,
    role: parsed.role ?? 'composer',
    displayName: parsed.displayName ?? parsed.name,
  };
}

export function getTokenExpiresInSeconds(token: string): number {
  const parsed = parsePayload(token);
  if (!parsed?.exp) return 0;
  return Math.max(0, parsed.exp - Math.floor(Date.now() / 1000));
}
