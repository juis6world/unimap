import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { type NewSavedRoomRow, type SavedRoomRow, savedRooms } from '@core/database/schema/saved';

@Injectable()
export class SavedRoomsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async upsert(values: NewSavedRoomRow): Promise<SavedRoomRow> {
    const [row] = await this.db
      .insert(savedRooms)
      .values(values)
      .onConflictDoUpdate({
        target: [savedRooms.userId, savedRooms.buildingCode, savedRooms.codeId],
        set: {
          floorNumber: values.floorNumber ?? null,
          label: values.label ?? null,
          category: values.category ?? null,
        },
      })
      .returning();
    if (!row) {
      throw new Error('SavedRoomsRepository.upsert returned no row');
    }
    return row;
  }

  async listByUser(userId: string): Promise<SavedRoomRow[]> {
    return this.db
      .select()
      .from(savedRooms)
      .where(eq(savedRooms.userId, userId))
      .orderBy(desc(savedRooms.createdAt));
  }

  async findByCode(
    userId: string,
    buildingCode: string,
    codeId: string,
  ): Promise<SavedRoomRow | null> {
    const [row] = await this.db
      .select()
      .from(savedRooms)
      .where(
        and(
          eq(savedRooms.userId, userId),
          eq(savedRooms.buildingCode, buildingCode),
          eq(savedRooms.codeId, codeId),
        ),
      )
      .limit(1);
    return row ?? null;
  }

  async deleteById(userId: string, id: string): Promise<boolean> {
    const result = await this.db
      .delete(savedRooms)
      .where(and(eq(savedRooms.userId, userId), eq(savedRooms.id, id)))
      .returning({ id: savedRooms.id });
    return result.length > 0;
  }
}
