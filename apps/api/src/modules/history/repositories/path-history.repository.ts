import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { buildings } from '@core/database/schema/buildings';
import {
  type NewPathHistoryRow,
  type PathHistoryRow,
  pathHistory,
} from '@core/database/schema/history';
import { rooms } from '@core/database/schema/rooms';

@Injectable()
export class PathHistoryRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewPathHistoryRow): Promise<PathHistoryRow> {
    const [row] = await this.db.insert(pathHistory).values(values).returning();
    if (!row) {
      throw new Error('PathHistoryRepository.insert returned no row');
    }
    return row;
  }

  async listByUser(userId: string, limit: number): Promise<PathHistoryRow[]> {
    return this.db
      .select()
      .from(pathHistory)
      .where(eq(pathHistory.userId, userId))
      .orderBy(desc(pathHistory.createdAt))
      .limit(limit);
  }

  async deleteByIdForUser(userId: string, id: string): Promise<boolean> {
    const result = await this.db
      .delete(pathHistory)
      .where(and(eq(pathHistory.userId, userId), eq(pathHistory.id, id)))
      .returning({ id: pathHistory.id });
    return result.length > 0;
  }

  async clearAllForUser(userId: string): Promise<number> {
    const result = await this.db
      .delete(pathHistory)
      .where(eq(pathHistory.userId, userId))
      .returning({ id: pathHistory.id });
    return result.length;
  }

  /**
   * Resolve human-readable labels for room codes, keyed by
   * `${buildingCode}|${codeId}`. Used to enrich history rows at read time so
   * the UI can show labels instead of raw codeIds.
   */
  async resolveRoomLabels(
    pairs: ReadonlyArray<{ buildingCode: string; codeId: string }>,
  ): Promise<Map<string, string | null>> {
    const result = new Map<string, string | null>();
    if (pairs.length === 0) return result;

    const codes = Array.from(new Set(pairs.map((p) => p.codeId)));
    const buildingCodes = Array.from(new Set(pairs.map((p) => p.buildingCode)));

    const rowsResult = await this.db
      .select({ buildingCode: buildings.code, codeId: rooms.codeId, label: rooms.label })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(and(inArray(buildings.code, buildingCodes), inArray(rooms.codeId, codes)));

    for (const row of rowsResult) {
      result.set(`${row.buildingCode}|${row.codeId}`, row.label);
    }
    return result;
  }

  async truncateExceedingForUser(userId: string, max: number): Promise<void> {
    await this.db.execute(sql`
      DELETE FROM ${pathHistory}
      WHERE id IN (
        SELECT id FROM ${pathHistory}
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        OFFSET ${max}
      )
    `);
  }
}
