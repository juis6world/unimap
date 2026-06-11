import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditLoggerService } from '@core/audit/audit-logger.service';
import {
  CORRELATION_ID_HEADER,
  REQUEST_STARTED_AT,
  type TimedIncomingMessage,
} from '@core/middlewares/correlation-id.middleware';

import '@core/auth/types/fastify-request.augment';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  constructor(private readonly auditLogger: AuditLoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const reply = context.switchToHttp().getResponse<FastifyReply>();
    const startedAt = (request.raw as TimedIncomingMessage)[REQUEST_STARTED_AT] ?? Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const elapsed = Date.now() - startedAt;
          this.logger.log(`[${request.method}] ${request.url} -> ${elapsed}ms`);

          const auth = request.authContext;
          const requestIdHeader = request.headers[CORRELATION_ID_HEADER];
          this.auditLogger.logRequest({
            ts: new Date().toISOString(),
            requestId: typeof requestIdHeader === 'string' ? requestIdHeader : null,
            method: request.method,
            url: request.url,
            status: reply.statusCode,
            durationMs: elapsed,
            userId: auth?.kind === 'authenticated' ? auth.userId : null,
            role: auth?.role ?? null,
            ip: request.ip ?? null,
            ok: true,
          });
        },
        // Errors are audited by AllExceptionsFilter: it also catches failures
        // thrown by guards, which never pass through interceptors.
        error: (error: unknown) => {
          const elapsed = Date.now() - startedAt;
          const message = error instanceof Error ? error.message : String(error);
          this.logger.warn(
            `[${request.method}] ${request.url} -> ${elapsed}ms (error: ${message})`,
          );
        },
      }),
    );
  }
}
