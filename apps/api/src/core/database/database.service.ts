import { Inject, Injectable, Logger } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';

export type DatabasePingResult = 'ok' | 'down';

@Injectable()
export class DatabaseService {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async ping(): Promise<DatabasePingResult> {
    try {
      await this.db.execute(sql`SELECT 1`);
      return 'ok';
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Postgres ping failed: ${message}`);
      return 'down';
    }
  }
}
