import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { type BuildingRow, type NewBuildingRow, buildings } from '@core/database/schema/buildings';

export type BuildingMetaUpdate = Partial<Pick<BuildingRow, 'name' | 'address'>>;

@Injectable()
export class BuildingsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewBuildingRow, tx?: DatabaseClient): Promise<BuildingRow> {
    const client = tx ?? this.db;
    const [row] = await client.insert(buildings).values(values).returning();
    if (!row) {
      throw new Error('BuildingsRepository.insert returned no row');
    }
    return row;
  }

  async findByCode(code: string, tx?: DatabaseClient): Promise<BuildingRow | null> {
    const client = tx ?? this.db;
    const [row] = await client.select().from(buildings).where(eq(buildings.code, code)).limit(1);
    return row ?? null;
  }

  async findById(id: string, tx?: DatabaseClient): Promise<BuildingRow | null> {
    const client = tx ?? this.db;
    const [row] = await client.select().from(buildings).where(eq(buildings.id, id)).limit(1);
    return row ?? null;
  }

  async listAll(tx?: DatabaseClient): Promise<BuildingRow[]> {
    const client = tx ?? this.db;
    return client.select().from(buildings);
  }

  async listLive(tx?: DatabaseClient): Promise<BuildingRow[]> {
    const client = tx ?? this.db;
    return client.select().from(buildings).where(eq(buildings.status, 'live'));
  }

  async finalize(id: string, tx?: DatabaseClient): Promise<BuildingRow | null> {
    const client = tx ?? this.db;
    const now = new Date();
    const [row] = await client
      .update(buildings)
      .set({ status: 'live', finalizedAt: now, updatedAt: now })
      .where(eq(buildings.id, id))
      .returning();
    return row ?? null;
  }

  async deleteById(id: string, tx?: DatabaseClient): Promise<boolean> {
    const client = tx ?? this.db;
    const result = await client
      .delete(buildings)
      .where(eq(buildings.id, id))
      .returning({ id: buildings.id });
    return result.length > 0;
  }

  async updateMeta(
    id: string,
    patch: BuildingMetaUpdate,
    tx?: DatabaseClient,
  ): Promise<BuildingRow | null> {
    const client = tx ?? this.db;
    if (Object.keys(patch).length === 0) {
      return this.findById(id, client);
    }
    const [row] = await client
      .update(buildings)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(buildings.id, id))
      .returning();
    return row ?? null;
  }
}
