import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import { Public } from '@core/auth/decorators/public.decorator';
import { Roles } from '@core/auth/decorators/roles.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { AUTH_ROUTE_PREFIX } from '@modules/auth/constants/auth.constants';
import { LoginDto } from '@modules/auth/dtos/login.dto';
import { RegisterDto } from '@modules/auth/dtos/register.dto';
import { VerifyEmailQueryDto } from '@modules/auth/dtos/verify-email-query.dto';
import { AuthService } from '@modules/auth/services/auth.service';
import { UsersService } from '@modules/users/services/users.service';

@Controller(AUTH_ROUTE_PREFIX)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Public()
  @Throttle({ default: { ttl: seconds(60), limit: 5 } })
  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  async register(
    @Body() dto: RegisterDto,
  ): Promise<{ status: 'verification_email_sent'; userId: string }> {
    const { userId } = await this.authService.register(dto.email, dto.password);
    return { status: 'verification_email_sent', userId };
  }

  @Public()
  @Throttle({ default: { ttl: seconds(60), limit: 10 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<{ status: 'ok'; role: AuthContext['role']; userId: string }> {
    const result = await this.authService.login(
      dto.email,
      dto.password,
      reply,
      this.authService.extractRequestMeta(request),
    );
    return { status: 'ok', role: result.user.role, userId: result.user.id };
  }

  @Public()
  @Throttle({ default: { ttl: seconds(60), limit: 20 } })
  @Post('guest')
  @HttpCode(HttpStatus.CREATED)
  async guest(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<{ status: 'ok'; role: 'guest'; userId: string }> {
    const result = await this.authService.loginAsGuest(
      reply,
      this.authService.extractRequestMeta(request),
    );
    return { status: 'ok', role: 'guest', userId: result.user.id };
  }

  @Public()
  @Throttle({ default: { ttl: seconds(60), limit: 20 } })
  @Get('verify')
  async verify(
    @Query() query: VerifyEmailQueryDto,
    @Req() request: FastifyRequest,
    @Res({ passthrough: false }) reply: FastifyReply,
  ): Promise<void> {
    const { redirectUrl } = await this.authService.verifyAndLogin(
      query.token,
      reply,
      this.authService.extractRequestMeta(request),
    );
    reply.redirect(redirectUrl, HttpStatus.FOUND);
  }

  @Public()
  @Throttle({ default: { ttl: seconds(60), limit: 60 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<{ status: 'ok'; role: AuthContext['role']; userId: string }> {
    const raw = this.authService.extractRefreshTokenFromCookies(request);
    if (!raw) {
      throw new UnauthorizedException('Refresh token cookie missing');
    }
    const result = await this.authService.refresh(
      raw,
      reply,
      this.authService.extractRequestMeta(request),
    );
    return { status: 'ok', role: result.user.role, userId: result.user.id };
  }

  @AllowGuest()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser() authContext: AuthContext | undefined,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.authService.logout(authContext, reply, this.authService.resolveAudience(request));
  }

  @Roles('user', 'admin')
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(
    @CurrentUser() authContext: AuthContext | undefined,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.authService.logoutAll(authContext, reply, this.authService.resolveAudience(request));
  }

  @AllowGuest()
  @Get('me')
  async me(@CurrentUser() authContext: AuthContext | undefined): Promise<{
    kind: 'authenticated' | 'guest';
    userId: string | null;
    role: AuthContext['role'];
    email: string | null;
    isAnonymous: boolean;
    emailVerifiedAt: string | null;
  }> {
    if (!authContext || authContext.kind === 'guest') {
      return {
        kind: 'guest',
        userId: null,
        role: 'guest',
        email: null,
        isAnonymous: true,
        emailVerifiedAt: null,
      };
    }

    const user = await this.usersService.findById(authContext.userId);
    if (!user) {
      throw new NotFoundException('Authenticated user not found');
    }

    return {
      kind: 'authenticated',
      userId: user.id,
      role: user.role,
      email: user.email,
      isAnonymous: user.isAnonymous,
      emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    };
  }
}
