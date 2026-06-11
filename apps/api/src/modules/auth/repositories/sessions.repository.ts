import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { type NewSessionRow, type SessionRow, sessions } from '@core/database/schema/sessions';

@Injectable()
export class SessionsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(row: NewSessionRow): Promise<SessionRow> {
    const [inserted] = await this.db.insert(sessions).values(row).returning();
    if (!inserted) {
      throw new Error('SessionsRepository.insert returned no row');
    }
    return inserted;
  }

  async findById(id: string): Promise<SessionRow | null> {
    const [row] = await this.db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
    return row ?? null;
  }

  async markRevoked(id: string, lastUsedAt: Date | null = null): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date(), lastUsedAt })
      .where(and(eq(sessions.id, id), isNull(sessions.revokedAt)));
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.familyId, familyId), isNull(sessions.revokedAt)));
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
  }
}
