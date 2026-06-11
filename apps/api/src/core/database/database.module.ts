import { Global, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres, { type Sql } from 'postgres';
import { EnvService } from '@core/config/env.service';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import { DatabaseService } from '@core/database/database.service';
import * as schema from '@core/database/schema';

export const POSTGRES_CLIENT = Symbol('POSTGRES_CLIENT');

@Global()
@Module({
  providers: [
    {
      provide: POSTGRES_CLIENT,
      inject: [EnvService],
      useFactory: (envService: EnvService): Sql => {
        return postgres(envService.get('DATABASE_URL'), {
          max: 10,
          idle_timeout: 20,
          connect_timeout: 5,
          onnotice: () => undefined,
        });
      },
    },
    {
      provide: DATABASE_CONNECTION,
      inject: [POSTGRES_CLIENT],
      useFactory: (client: Sql) => drizzle(client, { schema }),
    },
    DatabaseService,
  ],
  exports: [DATABASE_CONNECTION, DatabaseService],
})
export class DatabaseModule implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseModule.name);

  constructor(private readonly moduleRef: ModuleRef) {}

  async onApplicationShutdown(): Promise<void> {
    const client = this.moduleRef.get<Sql>(POSTGRES_CLIENT, { strict: false });
    if (!client) {
      return;
    }

    try {
      await client.end({ timeout: 5 });
      this.logger.log('Postgres pool closed');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Failed to close Postgres pool: ${message}`);
    }
  }
}
