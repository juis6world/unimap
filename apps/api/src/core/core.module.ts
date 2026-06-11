import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { EnvModule } from '@core/config/env.module';
import { DatabaseModule } from '@core/database/database.module';
import { CookieModule } from '@core/cookies/cookie.module';
import { StorageModule } from '@core/storage/storage.module';
import { AuditLoggerService } from '@core/audit/audit-logger.service';
import { AllExceptionsFilter } from '@core/filters/all-exceptions.filter';
import { LoggingInterceptor } from '@core/interceptors/logging.interceptor';
import { CorrelationIdMiddleware } from '@core/middlewares/correlation-id.middleware';
import { ZodValidationPipe } from '@core/pipes/zod-validation.pipe';

@Global()
@Module({
  imports: [EnvModule, DatabaseModule, CookieModule, StorageModule],
  providers: [
    AuditLoggerService,
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
  exports: [EnvModule, DatabaseModule, CookieModule, StorageModule, AuditLoggerService],
})
export class CoreModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
