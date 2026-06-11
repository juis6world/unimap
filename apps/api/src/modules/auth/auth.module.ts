import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AUTH_TOKEN_VERIFIER } from '@core/auth/contracts/token-verifier.contract';
import { JwtAuthGuard } from '@core/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@core/auth/guards/roles.guard';
import { AuthController } from '@modules/auth/controllers/auth.controller';
import { EmailVerificationTokensRepository } from '@modules/auth/repositories/email-verification-tokens.repository';
import { SessionsRepository } from '@modules/auth/repositories/sessions.repository';
import { AuthService } from '@modules/auth/services/auth.service';
import { EmailVerificationService } from '@modules/auth/services/email-verification.service';
import { PasswordService } from '@modules/auth/services/password.service';
import { SessionService } from '@modules/auth/services/session.service';
import { TokenService } from '@modules/auth/services/token.service';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { UsersModule } from '@modules/users/users.module';

@Module({
  imports: [UsersModule, NotificationsModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    PasswordService,
    TokenService,
    SessionService,
    EmailVerificationService,
    SessionsRepository,
    EmailVerificationTokensRepository,
    AuthService,
    { provide: AUTH_TOKEN_VERIFIER, useExisting: TokenService },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService, TokenService, AUTH_TOKEN_VERIFIER],
})
export class AuthModule {}
