import { randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { SessionRow } from '@core/database/schema/sessions';
import type { RefreshTokenPayload } from '@core/auth/types/jwt-payload.type';
import { PasswordService } from '@modules/auth/services/password.service';
import { type SignedToken, TokenService } from '@modules/auth/services/token.service';
import { SessionsRepository } from '@modules/auth/repositories/sessions.repository';

export interface SessionRequestMeta {
  readonly userAgent?: string | null;
  readonly ip?: string | null;
}

export interface IssuedRefresh {
  readonly sessionId: string;
  readonly familyId: string;
  readonly rawRefreshToken: string;
  readonly maxAgeSeconds: number;
  readonly expiresAt: Date;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly sessionsRepository: SessionsRepository,
    private readonly tokenService: TokenService,
    private readonly passwordService: PasswordService,
  ) {}

  async issueForUser(userId: string, meta: SessionRequestMeta): Promise<IssuedRefresh> {
    return this.createSession(userId, randomUUID(), meta);
  }

  async rotate(
    payload: RefreshTokenPayload,
    rawRefreshToken: string,
    meta: SessionRequestMeta,
  ): Promise<IssuedRefresh> {
    const row = await this.sessionsRepository.findById(payload.jti);

    if (!row || row.userId !== payload.sub || row.familyId !== payload.fid) {
      await this.sessionsRepository.revokeFamily(payload.fid);
      throw new UnauthorizedException('Session not found');
    }

    if (row.revokedAt) {
      await this.sessionsRepository.revokeFamily(payload.fid);
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    if (row.expiresAt.getTime() <= Date.now()) {
      await this.sessionsRepository.markRevoked(row.id);
      throw new UnauthorizedException('Session expired');
    }

    const matches = await this.passwordService.verifyTokenHash(
      rawRefreshToken,
      row.refreshTokenHash,
    );
    if (!matches) {
      await this.sessionsRepository.revokeFamily(payload.fid);
      throw new UnauthorizedException('Refresh token signature mismatch');
    }

    const issued = await this.createSession(payload.sub, payload.fid, meta);
    await this.sessionsRepository.markRevoked(row.id, new Date());
    return issued;
  }

  async revoke(sessionId: string): Promise<void> {
    await this.sessionsRepository.markRevoked(sessionId, new Date());
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.sessionsRepository.revokeAllForUser(userId);
  }

  private async createSession(
    userId: string,
    familyId: string,
    meta: SessionRequestMeta,
  ): Promise<IssuedRefresh> {
    const sessionId = randomUUID();
    const signed: SignedToken<RefreshTokenPayload> = await this.tokenService.signRefreshToken({
      sub: userId,
      jti: sessionId,
      fid: familyId,
    });

    const refreshTokenHash = await this.passwordService.hashToken(signed.token);
    const expiresAt = new Date(signed.payload.exp * 1000);

    const inserted: SessionRow = await this.sessionsRepository.insert({
      id: sessionId,
      userId,
      familyId,
      refreshTokenHash,
      userAgent: meta.userAgent ?? null,
      ip: meta.ip ?? null,
      expiresAt,
      lastUsedAt: new Date(),
    });

    return {
      sessionId: inserted.id,
      familyId: inserted.familyId,
      rawRefreshToken: signed.token,
      maxAgeSeconds: signed.maxAgeSeconds,
      expiresAt: inserted.expiresAt,
    };
  }
}
