import { Injectable } from '@nestjs/common';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { EnvService } from '@core/config/env.service';
import type { TokenVerifier } from '@core/auth/contracts/token-verifier.contract';
import type { AccessTokenPayload, RefreshTokenPayload } from '@core/auth/types/jwt-payload.type';

export interface SignedToken<TPayload extends Record<string, unknown>> {
  readonly token: string;
  readonly payload: TPayload & { iat: number; exp: number };
  readonly maxAgeSeconds: number;
}

@Injectable()
export class TokenService implements TokenVerifier {
  constructor(
    private readonly jwtService: JwtService,
    private readonly envService: EnvService,
  ) {}

  async signAccessToken(payload: AccessTokenPayload): Promise<SignedToken<AccessTokenPayload>> {
    return this.signWith<AccessTokenPayload>(
      payload,
      this.envService.get('JWT_ACCESS_SECRET'),
      this.envService.get('JWT_ACCESS_TTL'),
    );
  }

  async signRefreshToken(payload: RefreshTokenPayload): Promise<SignedToken<RefreshTokenPayload>> {
    return this.signWith<RefreshTokenPayload>(
      payload,
      this.envService.get('JWT_REFRESH_SECRET'),
      this.envService.get('JWT_REFRESH_TTL'),
    );
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    return this.jwtService.verifyAsync<AccessTokenPayload>(token, {
      secret: this.envService.get('JWT_ACCESS_SECRET'),
    });
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    return this.jwtService.verifyAsync<RefreshTokenPayload>(token, {
      secret: this.envService.get('JWT_REFRESH_SECRET'),
    });
  }

  private async signWith<TPayload extends Record<string, unknown>>(
    payload: TPayload,
    secret: string,
    expiresIn: string,
  ): Promise<SignedToken<TPayload>> {
    const token = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: expiresIn as JwtSignOptions['expiresIn'],
    });
    const decoded = this.jwtService.decode<(TPayload & { iat: number; exp: number }) | null>(token);
    if (!decoded || typeof decoded.exp !== 'number' || typeof decoded.iat !== 'number') {
      throw new Error('Failed to decode freshly signed JWT');
    }
    const nowSeconds = Math.floor(Date.now() / 1000);
    return {
      token,
      payload: decoded,
      maxAgeSeconds: Math.max(0, decoded.exp - nowSeconds),
    };
  }
}
