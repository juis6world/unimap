import { Injectable, NestMiddleware } from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { randomUUID } from 'node:crypto';

export const CORRELATION_ID_HEADER = 'x-request-id';

/** Marker property carrying the request start time for duration auditing. */
export const REQUEST_STARTED_AT = Symbol('requestStartedAt');

export type TimedIncomingMessage = FastifyRequest['raw'] & {
  [REQUEST_STARTED_AT]?: number;
};

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: TimedIncomingMessage, res: FastifyReply['raw'], next: (err?: unknown) => void): void {
    const incoming = req.headers[CORRELATION_ID_HEADER];
    const correlationId =
      typeof incoming === 'string' && incoming.length > 0 ? incoming : randomUUID();

    req.headers[CORRELATION_ID_HEADER] = correlationId;
    req[REQUEST_STARTED_AT] = Date.now();
    res.setHeader(CORRELATION_ID_HEADER, correlationId);

    next();
  }
}
