import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import {
  type NewSavedRouteRow,
  type SavedRouteRow,
  savedRoutes,
} from '@core/database/schema/saved';

@Injectable()
export class SavedRoutesRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async upsert(values: NewSavedRouteRow): Promise<SavedRouteRow> {
    const [row] = await this.db
      .insert(savedRoutes)
      .values(values)
      .onConflictDoUpdate({
        target: [
          savedRoutes.userId,
          savedRoutes.buildingCode,
          savedRoutes.fromRoomCode,
          savedRoutes.toRoomCode,
        ],
        set: {
          fromLabel: values.fromLabel ?? null,
          toLabel: values.toLabel ?? null,
          totalDistance: values.totalDistance ?? null,
          floorsTraversed: values.floorsTraversed ?? [],
        },
      })
      .returning();
    if (!row) {
      throw new Error('SavedRoutesRepository.upsert returned no row');
    }
    return row;
  }

  async listByUser(userId: string): Promise<SavedRouteRow[]> {
    return this.db
      .select()
      .from(savedRoutes)
      .where(eq(savedRoutes.userId, userId))
      .orderBy(desc(savedRoutes.createdAt));
  }

  async deleteById(userId: string, id: string): Promise<boolean> {
    const result = await this.db
      .delete(savedRoutes)
      .where(and(eq(savedRoutes.userId, userId), eq(savedRoutes.id, id)))
      .returning({ id: savedRoutes.id });
    return result.length > 0;
  }
}
