import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { type FloorRow, type NewFloorRow, floors } from '@core/database/schema/floors';

@Injectable()
export class FloorsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewFloorRow, tx?: DatabaseClient): Promise<FloorRow> {
    const client = tx ?? this.db;
    const [row] = await client.insert(floors).values(values).returning();
    if (!row) {
      throw new Error('FloorsRepository.insert returned no row');
    }
    return row;
  }

  async findByBuildingAndNumber(
    buildingId: string,
    number: number,
    tx?: DatabaseClient,
  ): Promise<FloorRow | null> {
    const client = tx ?? this.db;
    const [row] = await client
      .select()
      .from(floors)
      .where(and(eq(floors.buildingId, buildingId), eq(floors.number, number)))
      .limit(1);
    return row ?? null;
  }

  async findById(id: string, tx?: DatabaseClient): Promise<FloorRow | null> {
    const client = tx ?? this.db;
    const [row] = await client.select().from(floors).where(eq(floors.id, id)).limit(1);
    return row ?? null;
  }

  async listByBuilding(buildingId: string, tx?: DatabaseClient): Promise<FloorRow[]> {
    const client = tx ?? this.db;
    return client.select().from(floors).where(eq(floors.buildingId, buildingId));
  }

  async setActiveAsset(
    floorId: string,
    assetId: string,
    tx?: DatabaseClient,
  ): Promise<FloorRow | null> {
    const client = tx ?? this.db;
    const [row] = await client
      .update(floors)
      .set({ activeAssetId: assetId, updatedAt: new Date() })
      .where(eq(floors.id, floorId))
      .returning();
    return row ?? null;
  }

  async deleteById(floorId: string, tx?: DatabaseClient): Promise<void> {
    const client = tx ?? this.db;
    await client.delete(floors).where(eq(floors.id, floorId));
  }
}
