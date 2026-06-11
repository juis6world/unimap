import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { AuditLoggerService } from '@core/audit/audit-logger.service';
import {
  CORRELATION_ID_HEADER,
  REQUEST_STARTED_AT,
  type TimedIncomingMessage,
} from '@core/middlewares/correlation-id.middleware';

import '@core/auth/types/fastify-request.augment';

type ErrorResponseBody = {
  statusCode: number;
  message: string;
  error: string;
  path: string;
  timestamp: string;
  details?: unknown;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly auditLogger: AuditLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      // GraphQL errors are serialized by mercurius; rethrow untouched.
      throw exception;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    const payload = this.buildPayload(exception, request.url);

    if (payload.statusCode >= 500) {
      this.logger.error(
        `[${request.method}] ${request.url} -> ${payload.statusCode} ${payload.message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(`[${request.method}] ${request.url} -> ${payload.statusCode}`);
    }

    this.audit(request, payload, exception);

    void response.status(payload.statusCode).send(payload);
  }

  private audit(request: FastifyRequest, payload: ErrorResponseBody, exception: unknown): void {
    const startedAt = (request.raw as TimedIncomingMessage)[REQUEST_STARTED_AT];
    const requestIdHeader = request.headers[CORRELATION_ID_HEADER];
    const auth = request.authContext;

    this.auditLogger.logRequest({
      ts: new Date().toISOString(),
      requestId: typeof requestIdHeader === 'string' ? requestIdHeader : null,
      method: request.method,
      url: request.url,
      status: payload.statusCode,
      durationMs: typeof startedAt === 'number' ? Date.now() - startedAt : null,
      userId: auth?.kind === 'authenticated' ? auth.userId : null,
      role: auth?.role ?? null,
      ip: request.ip ?? null,
      ok: false,
      error: {
        name: payload.error,
        message: payload.message,
        details:
          payload.details ??
          (payload.statusCode >= 500 && exception instanceof Error ? exception.stack : undefined),
      },
    });
  }

  private buildPayload(exception: unknown, path: string): ErrorResponseBody {
    const timestamp = new Date().toISOString();

    if (exception instanceof ZodError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Validation failed',
        error: 'Bad Request',
        details: exception.issues,
        path,
        timestamp,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const responseBody = exception.getResponse();
      const isObject = typeof responseBody === 'object' && responseBody !== null;

      const message = isObject
        ? ((responseBody as { message?: string | string[] }).message ?? exception.message)
        : String(responseBody);
      const errorName = isObject
        ? ((responseBody as { error?: string }).error ?? exception.name)
        : exception.name;

      return {
        statusCode: status,
        message: Array.isArray(message) ? message.join('; ') : message,
        error: errorName,
        path,
        timestamp,
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'InternalServerError',
      path,
      timestamp,
    };
  }
}
