import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import {
  type NewRoomSearchHistoryRow,
  type RoomSearchHistoryRow,
  roomSearchHistory,
} from '@core/database/schema/history';

@Injectable()
export class RoomSearchHistoryRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewRoomSearchHistoryRow): Promise<RoomSearchHistoryRow> {
    const [row] = await this.db.insert(roomSearchHistory).values(values).returning();
    if (!row) {
      throw new Error('RoomSearchHistoryRepository.insert returned no row');
    }
    return row;
  }

  async listByUser(userId: string, limit: number): Promise<RoomSearchHistoryRow[]> {
    return this.db
      .select()
      .from(roomSearchHistory)
      .where(eq(roomSearchHistory.userId, userId))
      .orderBy(desc(roomSearchHistory.createdAt))
      .limit(limit);
  }

  async deleteByIdForUser(userId: string, id: string): Promise<boolean> {
    const result = await this.db
      .delete(roomSearchHistory)
      .where(and(eq(roomSearchHistory.userId, userId), eq(roomSearchHistory.id, id)))
      .returning({ id: roomSearchHistory.id });
    return result.length > 0;
  }

  async clearAllForUser(userId: string): Promise<number> {
    const result = await this.db
      .delete(roomSearchHistory)
      .where(eq(roomSearchHistory.userId, userId))
      .returning({ id: roomSearchHistory.id });
    return result.length;
  }

  async truncateExceedingForUser(userId: string, max: number): Promise<void> {
    await this.db.execute(sql`
      DELETE FROM ${roomSearchHistory}
      WHERE id IN (
        SELECT id FROM ${roomSearchHistory}
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        OFFSET ${max}
      )
    `);
  }
}
