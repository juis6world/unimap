import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { resolveAudience } from '@core/auth/audience';
import { EnvService } from '@core/config/env.service';
import { CookieService } from '@core/cookies/cookie.service';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import {
  accessTokenCookieName,
  refreshTokenCookieName,
  type CookieAudience,
} from '@core/cookies/cookie.constants';
import {
  EMAIL_NOT_VERIFIED_CODE,
  INVALID_CREDENTIALS_CODE,
} from '@modules/auth/constants/auth.constants';
import { EmailVerificationService } from '@modules/auth/services/email-verification.service';
import { PasswordService } from '@modules/auth/services/password.service';
import { SessionService } from '@modules/auth/services/session.service';
import { TokenService } from '@modules/auth/services/token.service';
import {
  EMAIL_SENDER,
  type EmailSender,
} from '@modules/notifications/contracts/email-sender.contract';
import type { User } from '@modules/users/types/user.types';
import { UsersService } from '@modules/users/services/users.service';

export interface RequestMeta {
  readonly userAgent: string | null;
  readonly ip: string | null;
  /** Which frontend the request came from — scopes the session cookies. */
  readonly audience: CookieAudience;
}

export interface AuthSessionResult {
  readonly user: User;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly cookieService: CookieService,
    private readonly envService: EnvService,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
  ) {}

  async register(email: string, password: string): Promise<{ userId: string }> {
    const passwordHash = await this.passwordService.hashPassword(password);
    const user = await this.usersService.createPendingUser(email, passwordHash);
    await this.dispatchVerificationEmail(user);
    return { userId: user.id };
  }

  async login(
    email: string,
    password: string,
    reply: FastifyReply,
    meta: RequestMeta,
  ): Promise<AuthSessionResult> {
    const user = await this.usersService.findByEmailWithCredentials(email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        code: INVALID_CREDENTIALS_CODE,
      });
    }
    const matches = await this.passwordService.verifyPassword(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        code: INVALID_CREDENTIALS_CODE,
      });
    }
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException({
        message: 'Email not verified. Please confirm your email first.',
        code: EMAIL_NOT_VERIFIED_CODE,
      });
    }

    await this.issueSessionCookies(user, reply, meta);
    return { user };
  }

  async loginAsGuest(reply: FastifyReply, meta: RequestMeta): Promise<AuthSessionResult> {
    const user = await this.usersService.createGuestUser();
    await this.issueSessionCookies(user, reply, meta);
    return { user };
  }

  async verifyAndLogin(
    token: string,
    reply: FastifyReply,
    meta: RequestMeta,
  ): Promise<AuthSessionResult & { redirectUrl: string }> {
    const { userId } = await this.emailVerificationService.consume(token);
    const user = await this.usersService.markEmailVerified(userId);
    await this.issueSessionCookies(user, reply, meta);
    // `?verified=1` triggers the success toast in the web app.
    const appUrl = this.envService.get('APP_URL').replace(/\/$/, '');
    return {
      user,
      redirectUrl: `${appUrl}/?verified=1`,
    };
  }

  async refresh(
    rawRefreshToken: string,
    reply: FastifyReply,
    meta: RequestMeta,
  ): Promise<AuthSessionResult> {
    let payload;
    try {
      payload = await this.tokenService.verifyRefreshToken(rawRefreshToken);
    } catch {
      this.cookieService.clearAuthCookies(reply, meta.audience);
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const issued = await this.sessionService.rotate(payload, rawRefreshToken, meta);
    const user = await this.usersService.requireById(payload.sub);

    const access = await this.tokenService.signAccessToken({
      sub: user.id,
      role: user.role,
      sid: issued.sessionId,
    });

    this.cookieService.setAccessToken(reply, access.token, access.maxAgeSeconds, meta.audience);
    this.cookieService.setRefreshToken(
      reply,
      issued.rawRefreshToken,
      issued.maxAgeSeconds,
      meta.audience,
    );

    return { user };
  }

  async logout(
    authContext: AuthContext | undefined,
    reply: FastifyReply,
    audience: CookieAudience,
  ): Promise<void> {
    if (authContext?.kind === 'authenticated') {
      await this.sessionService.revoke(authContext.sessionId);
    }
    this.cookieService.clearAuthCookies(reply, audience);
  }

  async logoutAll(
    authContext: AuthContext | undefined,
    reply: FastifyReply,
    audience: CookieAudience,
  ): Promise<void> {
    if (authContext?.kind === 'authenticated') {
      await this.sessionService.revokeAllForUser(authContext.userId);
    }
    this.cookieService.clearAuthCookies(reply, audience);
  }

  extractRequestMeta(request: FastifyRequest): RequestMeta {
    const uaHeader = request.headers['user-agent'];
    const userAgent = typeof uaHeader === 'string' ? uaHeader.slice(0, 512) : null;
    return {
      userAgent,
      ip: request.ip ?? null,
      audience: this.resolveAudience(request),
    };
  }

  resolveAudience(request: FastifyRequest): CookieAudience {
    return resolveAudience(request, this.envService.get('ADMIN_URL'));
  }

  extractAccessTokenFromCookies(request: FastifyRequest): string | null {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[accessTokenCookieName(this.resolveAudience(request))] ?? null;
  }

  extractRefreshTokenFromCookies(request: FastifyRequest): string | null {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[refreshTokenCookieName(this.resolveAudience(request))] ?? null;
  }

  private async dispatchVerificationEmail(user: User): Promise<void> {
    if (!user.email) {
      throw new Error('Cannot dispatch verification email: user has no email');
    }
    const issued = await this.emailVerificationService.issueForUser(user.id);
    // The link must hit the API itself (GET /api/auth/verify), which then
    // 302-redirects to the web app. The web app has no /auth/verify route, so
    // linking to APP_URL would dead-end in a 404 and block registration.
    const apiUrl = this.envService.get('API_PUBLIC_URL').replace(/\/$/, '');
    const verificationUrl = `${apiUrl}/api/auth/verify?token=${encodeURIComponent(issued.compositeToken)}`;

    await this.emailSender.sendVerificationEmail({
      to: user.email,
      verificationUrl,
      expiresAt: issued.expiresAt,
    });

    this.logger.log(`Verification email dispatched for user ${user.id}`);
  }

  private async issueSessionCookies(
    user: User,
    reply: FastifyReply,
    meta: RequestMeta,
  ): Promise<void> {
    const refresh = await this.sessionService.issueForUser(user.id, meta);
    const access = await this.tokenService.signAccessToken({
      sub: user.id,
      role: user.role,
      sid: refresh.sessionId,
    });

    this.cookieService.setAccessToken(reply, access.token, access.maxAgeSeconds, meta.audience);
    this.cookieService.setRefreshToken(
      reply,
      refresh.rawRefreshToken,
      refresh.maxAgeSeconds,
      meta.audience,
    );
  }
}
