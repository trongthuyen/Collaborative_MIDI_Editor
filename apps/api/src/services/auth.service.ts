import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import { eq } from 'drizzle-orm';
import { db } from '../db/connection';
import { usersTable } from '../db/schema';
import { UnauthorizedError, ValidationError } from '../utils/errors';
import type { IRegisterDTO, ILoginDTO, JwtPayload } from '../shared';
import { JWT_ACCESS_TOKEN_EXPIRY, JWT_REFRESH_TOKEN_EXPIRY } from '../shared';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export class AuthService {
  async register(dto: IRegisterDTO) {
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, dto.email));
    if (existing) throw new ValidationError('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const [user] = await db
      .insert(usersTable)
      .values({
        email: dto.email,
        passwordHash,
        displayName: dto.displayName,
      })
      .returning({
        userId: usersTable.userId,
        email: usersTable.email,
        displayName: usersTable.displayName,
        role: usersTable.role,
      });

    return user;
  }

  async login(dto: ILoginDTO) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, dto.email));
    if (!user) throw new UnauthorizedError('Invalid credentials');

    const validPassword = await bcrypt.compare(dto.password, user.passwordHash);
    if (!validPassword) throw new UnauthorizedError('Invalid credentials');

    if (user.twoFactorEnabled) {
      if (!dto.twoFactorCode) {
        throw new UnauthorizedError('2FA code required');
      }
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret!,
        encoding: 'base32',
        token: dto.twoFactorCode,
      });
      if (!verified) throw new UnauthorizedError('Invalid 2FA code');
    }

    return this.generateTokens(user.userId, user.email, user.role, user.displayName);
  }

  async enable2FA(userId: string) {
    const secret = speakeasy.generateSecret({ length: 20 });

    await db
      .update(usersTable)
      .set({
        twoFactorEnabled: true,
        twoFactorSecret: secret.base32,
        updatedAt: new Date(),
      })
      .where(eq(usersTable.userId, userId));

    return {
      secret: secret.base32,
      otpauthUrl: secret.otpauth_url!,
    };
  }

  async refreshToken(token: string) {
    try {
      const payload = jwt.verify(token, JWT_REFRESH_SECRET) as JwtPayload;
      const [user] = await db.select().from(usersTable).where(eq(usersTable.userId, payload.sub));
      if (!user) throw new UnauthorizedError('User not found');
      return this.generateTokens(user.userId, user.email, user.role, user.displayName);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }

  private generateTokens(userId: string, email: string, role: string, displayName?: string) {
    const payload: JwtPayload = { sub: userId, email, role, displayName };

    const accessToken = jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_ACCESS_TOKEN_EXPIRY,
    });
    const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, {
      expiresIn: JWT_REFRESH_TOKEN_EXPIRY,
    });

    return { accessToken, refreshToken };
  }
}
