import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';
import type { FastifyRequest } from 'fastify';
import { Public } from '@core/auth/decorators/public.decorator';
import { AuditLoggerService } from '@core/audit/audit-logger.service';
import { ClientLogBatchDto } from '@modules/client-logs/dtos/client-log.dto';

/**
 * Sink for frontend-side request failures (network/CORS errors never reach the
 * backend request pipeline, so the frontends report them here explicitly).
 * Entries are appended to `logs/client-YYYY-MM-DD.log`.
 */
@Controller('client-logs')
export class ClientLogsController {
  constructor(private readonly auditLogger: AuditLoggerService) {}

  @Public()
  @Throttle({ default: { ttl: seconds(60), limit: 30 } })
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  ingest(@Body() dto: ClientLogBatchDto, @Req() request: FastifyRequest): { status: 'ok' } {
    const uaHeader = request.headers['user-agent'];
    const userAgent = typeof uaHeader === 'string' ? uaHeader.slice(0, 256) : null;

    for (const entry of dto.entries) {
      this.auditLogger.logClientEntry({
        ts: new Date().toISOString(),
        app: entry.app,
        level: entry.level,
        message: entry.message,
        method: entry.method,
        url: entry.url,
        status: entry.status,
        details: entry.details,
        userAgent,
        ip: request.ip ?? null,
      });
    }
    return { status: 'ok' };
  }
}
