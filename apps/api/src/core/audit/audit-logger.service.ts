import { appendFile, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

export interface RequestAuditEntry {
  readonly ts: string;
  readonly requestId: string | null;
  readonly method: string;
  readonly url: string;
  readonly status: number;
  readonly durationMs: number | null;
  readonly userId: string | null;
  readonly role: string | null;
  readonly ip: string | null;
  readonly ok: boolean;
  readonly error?: {
    readonly name: string;
    readonly message: string;
    readonly details?: unknown;
  };
}

export interface ClientAuditEntry {
  readonly ts: string;
  readonly app: string;
  readonly level: string;
  readonly message: string;
  readonly method?: string;
  readonly url?: string;
  readonly status?: number;
  readonly details?: unknown;
  readonly userAgent?: string | null;
  readonly ip?: string | null;
}

/**
 * Append-only JSON-lines audit log. Every HTTP request (success and failure)
 * lands in `logs/requests-YYYY-MM-DD.log`; failures reported by the web/admin
 * frontends land in `logs/client-YYYY-MM-DD.log`. One JSON object per line so
 * the files are trivially greppable / machine-parsable.
 */
@Injectable()
export class AuditLoggerService implements OnModuleInit {
  private readonly logger = new Logger(AuditLoggerService.name);
  private readonly dir = resolve(process.cwd(), 'logs');
  private writeFailureReported = false;

  onModuleInit(): void {
    try {
      mkdirSync(this.dir, { recursive: true });
    } catch (error) {
      this.logger.error(`Cannot create audit log directory ${this.dir}: ${String(error)}`);
    }
  }

  logRequest(entry: RequestAuditEntry): void {
    this.append(`requests-${this.dateSuffix()}.log`, entry);
  }

  logClientEntry(entry: ClientAuditEntry): void {
    this.append(`client-${this.dateSuffix()}.log`, entry);
  }

  private dateSuffix(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private append(fileName: string, payload: unknown): void {
    const line = `${JSON.stringify(payload)}\n`;
    appendFile(join(this.dir, fileName), line, (error) => {
      if (error && !this.writeFailureReported) {
        this.writeFailureReported = true;
        this.logger.error(`Audit log write failed (${fileName}): ${error.message}`);
      }
    });
  }
}
