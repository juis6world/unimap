import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import {
  type EmailVerificationTokenRow,
  type NewEmailVerificationTokenRow,
  emailVerificationTokens,
} from '@core/database/schema/email-verification-tokens';

@Injectable()
export class EmailVerificationTokensRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(row: NewEmailVerificationTokenRow): Promise<EmailVerificationTokenRow> {
    const [inserted] = await this.db.insert(emailVerificationTokens).values(row).returning();
    if (!inserted) {
      throw new Error('EmailVerificationTokensRepository.insert returned no row');
    }
    return inserted;
  }

  async findById(id: string): Promise<EmailVerificationTokenRow | null> {
    const [row] = await this.db
      .select()
      .from(emailVerificationTokens)
      .where(eq(emailVerificationTokens.id, id))
      .limit(1);
    return row ?? null;
  }

  async markConsumed(id: string): Promise<void> {
    await this.db
      .update(emailVerificationTokens)
      .set({ consumedAt: new Date() })
      .where(and(eq(emailVerificationTokens.id, id), isNull(emailVerificationTokens.consumedAt)));
  }

  async invalidateAllForUser(userId: string): Promise<void> {
    await this.db
      .update(emailVerificationTokens)
      .set({ consumedAt: new Date() })
      .where(
        and(eq(emailVerificationTokens.userId, userId), isNull(emailVerificationTokens.consumedAt)),
      );
  }
}
