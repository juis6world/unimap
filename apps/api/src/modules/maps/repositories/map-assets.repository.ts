import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, max } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { type MapAssetRow, type NewMapAssetRow, mapAssets } from '@core/database/schema/map-assets';

@Injectable()
export class MapAssetsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewMapAssetRow, tx?: DatabaseClient): Promise<MapAssetRow> {
    const client = tx ?? this.db;
    const [row] = await client.insert(mapAssets).values(values).returning();
    if (!row) {
      throw new Error('MapAssetsRepository.insert returned no row');
    }
    return row;
  }

  async findById(id: string, tx?: DatabaseClient): Promise<MapAssetRow | null> {
    const client = tx ?? this.db;
    const [row] = await client.select().from(mapAssets).where(eq(mapAssets.id, id)).limit(1);
    return row ?? null;
  }

  async findByFloorAndSha(
    floorId: string,
    sha256: string,
    tx?: DatabaseClient,
  ): Promise<MapAssetRow | null> {
    const client = tx ?? this.db;
    const [row] = await client
      .select()
      .from(mapAssets)
      .where(and(eq(mapAssets.floorId, floorId), eq(mapAssets.sha256, sha256)))
      .limit(1);
    return row ?? null;
  }

  async listByFloor(floorId: string, tx?: DatabaseClient): Promise<MapAssetRow[]> {
    const client = tx ?? this.db;
    return client
      .select()
      .from(mapAssets)
      .where(eq(mapAssets.floorId, floorId))
      .orderBy(desc(mapAssets.version));
  }

  async getNextVersion(floorId: string, tx?: DatabaseClient): Promise<number> {
    const client = tx ?? this.db;
    const [row] = await client
      .select({ value: max(mapAssets.version) })
      .from(mapAssets)
      .where(eq(mapAssets.floorId, floorId));
    return (row?.value ?? 0) + 1;
  }
}
