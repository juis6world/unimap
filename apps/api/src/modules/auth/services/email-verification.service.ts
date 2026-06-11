import { randomBytes, randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EnvService } from '@core/config/env.service';
import { EMAIL_VERIFICATION_TOKEN_BYTES } from '@modules/auth/constants/auth.constants';
import { EmailVerificationTokensRepository } from '@modules/auth/repositories/email-verification-tokens.repository';
import { PasswordService } from '@modules/auth/services/password.service';

export interface IssuedVerificationToken {
  readonly tokenId: string;
  readonly rawToken: string;
  readonly compositeToken: string;
  readonly expiresAt: Date;
}

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly repository: EmailVerificationTokensRepository,
    private readonly passwordService: PasswordService,
    private readonly envService: EnvService,
  ) {}

  async issueForUser(userId: string): Promise<IssuedVerificationToken> {
    await this.repository.invalidateAllForUser(userId);

    const tokenId = randomUUID();
    const rawToken = randomBytes(EMAIL_VERIFICATION_TOKEN_BYTES).toString('base64url');
    const tokenHash = await this.passwordService.hashToken(rawToken);

    const ttlMinutes = this.envService.get('EMAIL_VERIFICATION_TTL_MIN');
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    await this.repository.insert({
      id: tokenId,
      userId,
      tokenHash,
      expiresAt,
    });

    return {
      tokenId,
      rawToken,
      compositeToken: `${tokenId}.${rawToken}`,
      expiresAt,
    };
  }

  async consume(compositeToken: string): Promise<{ userId: string }> {
    const [tokenId, rawToken] = compositeToken.split('.', 2);
    if (!tokenId || !rawToken) {
      throw new UnauthorizedException('Malformed verification token');
    }

    const row = await this.repository.findById(tokenId);
    if (!row) {
      throw new UnauthorizedException('Verification token not found');
    }
    if (row.consumedAt) {
      throw new UnauthorizedException('Verification token already used');
    }
    if (row.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Verification token expired');
    }

    const matches = await this.passwordService.verifyTokenHash(rawToken, row.tokenHash);
    if (!matches) {
      throw new UnauthorizedException('Verification token mismatch');
    }

    await this.repository.markConsumed(tokenId);
    return { userId: row.userId };
  }
}
