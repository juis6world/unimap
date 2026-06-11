import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, notInArray, sql, type SQL } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { buildings } from '@core/database/schema/buildings';
import { rooms, type NewRoomRow, type RoomRow } from '@core/database/schema/rooms';

export interface RoomUpsertInput {
  readonly buildingId: string;
  readonly floorId: string;
  readonly floorNumber: number;
  readonly codeId: string;
  readonly label: string | null;
  readonly category: string | null;
  readonly keywords: readonly string[];
  readonly accessible: boolean | null;
  readonly primaryNodeId: string | null;
}

export interface RoomSearchFilter {
  readonly q?: string;
  readonly buildingCode?: string;
  readonly categories?: readonly string[];
  readonly liveOnly?: boolean;
  readonly limit: number;
  readonly offset: number;
}

export interface RoomSearchResultItem {
  readonly room: RoomRow;
  readonly buildingCode: string;
  readonly buildingName: string;
}

export type RoomDetailsResult = RoomSearchResultItem;

@Injectable()
export class RoomsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async upsertByBuildingAndCode(input: RoomUpsertInput, tx?: DatabaseClient): Promise<RoomRow> {
    const client = tx ?? this.db;
    const haystack = buildSearchHaystack(input);
    const insert: NewRoomRow = {
      buildingId: input.buildingId,
      floorId: input.floorId,
      floorNumber: input.floorNumber,
      codeId: input.codeId,
      label: input.label,
      category: input.category,
      keywords: [...input.keywords],
      accessible: input.accessible,
      primaryNodeId: input.primaryNodeId,
      searchHaystack: haystack,
    };
    const [row] = await client
      .insert(rooms)
      .values(insert)
      .onConflictDoUpdate({
        target: [rooms.buildingId, rooms.codeId],
        set: {
          floorId: input.floorId,
          floorNumber: input.floorNumber,
          label: input.label,
          category: input.category,
          keywords: [...input.keywords],
          accessible: input.accessible,
          primaryNodeId: input.primaryNodeId,
          searchHaystack: haystack,
          updatedAt: new Date(),
        },
      })
      .returning();
    if (!row) {
      throw new Error('RoomsRepository.upsertByBuildingAndCode returned no row');
    }
    return row;
  }

  async deleteByFloorExceptCodes(
    floorId: string,
    keepCodes: readonly string[],
    tx?: DatabaseClient,
  ): Promise<number> {
    const client = tx ?? this.db;
    const condition: SQL =
      keepCodes.length === 0
        ? eq(rooms.floorId, floorId)
        : and(eq(rooms.floorId, floorId), notInArray(rooms.codeId, [...keepCodes]))!;
    const result = await client.delete(rooms).where(condition).returning({ id: rooms.id });
    return result.length;
  }

  async findByCode(
    buildingCode: string,
    codeId: string,
    options: { liveOnly?: boolean } = {},
    tx?: DatabaseClient,
  ): Promise<RoomDetailsResult | null> {
    const client = tx ?? this.db;
    const liveOnly = options.liveOnly ?? false;
    const conditions: SQL[] = [eq(buildings.code, buildingCode), eq(rooms.codeId, codeId)];
    if (liveOnly) {
      conditions.push(eq(buildings.status, 'live'));
    }
    const [row] = await client
      .select({
        room: rooms,
        buildingCode: buildings.code,
        buildingName: buildings.name,
      })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(and(...conditions))
      .limit(1);
    return row
      ? { room: row.room, buildingCode: row.buildingCode, buildingName: row.buildingName }
      : null;
  }

  async findByCodeOnly(
    buildingCode: string,
    codeId: string,
    tx?: DatabaseClient,
  ): Promise<RoomRow | null> {
    const client = tx ?? this.db;
    const [row] = await client
      .select({ room: rooms })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(and(eq(buildings.code, buildingCode), eq(rooms.codeId, codeId)))
      .limit(1);
    return row?.room ?? null;
  }

  async listByFloor(floorId: string, tx?: DatabaseClient): Promise<RoomRow[]> {
    const client = tx ?? this.db;
    return client.select().from(rooms).where(eq(rooms.floorId, floorId)).orderBy(asc(rooms.codeId));
  }

  async listCategoriesLive(tx?: DatabaseClient): Promise<string[]> {
    const client = tx ?? this.db;
    const rowsResult = await client
      .selectDistinct({ category: rooms.category })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(and(eq(buildings.status, 'live'), sql`${rooms.category} IS NOT NULL`));
    return rowsResult
      .map((r) => r.category)
      .filter((c): c is string => typeof c === 'string' && c.length > 0)
      .sort();
  }

  async search(filter: RoomSearchFilter, tx?: DatabaseClient): Promise<RoomSearchResultItem[]> {
    const client = tx ?? this.db;
    const conditions: SQL[] = [];
    if (filter.liveOnly) {
      conditions.push(eq(buildings.status, 'live'));
    }
    if (filter.buildingCode) {
      conditions.push(eq(buildings.code, filter.buildingCode));
    }
    if (filter.categories && filter.categories.length > 0) {
      conditions.push(inArray(rooms.category, [...filter.categories]));
    }

    const trimmed = filter.q?.trim() ?? '';
    let orderBy: SQL;
    if (trimmed.length > 0) {
      const lowered = trimmed.toLowerCase();
      conditions.push(
        sql`(
          ${rooms.searchHaystack} ILIKE ${'%' + lowered + '%'}
          OR word_similarity(${lowered}, ${rooms.searchHaystack}) > 0.25
        )`,
      );
      orderBy = sql`word_similarity(${lowered}, ${rooms.searchHaystack}) DESC, ${rooms.codeId} ASC`;
    } else {
      orderBy = sql`${rooms.codeId} ASC`;
    }

    const rowsResult = await client
      .select({
        room: rooms,
        buildingCode: buildings.code,
        buildingName: buildings.name,
      })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(orderBy)
      .limit(filter.limit)
      .offset(filter.offset);

    return rowsResult.map((row) => ({
      room: row.room,
      buildingCode: row.buildingCode,
      buildingName: row.buildingName,
    }));
  }

  async listByCategory(
    category: string,
    options: { liveOnly?: boolean; limit: number; offset: number },
    tx?: DatabaseClient,
  ): Promise<RoomSearchResultItem[]> {
    const client = tx ?? this.db;
    const conditions: SQL[] = [eq(rooms.category, category)];
    if (options.liveOnly) {
      conditions.push(eq(buildings.status, 'live'));
    }
    const rowsResult = await client
      .select({
        room: rooms,
        buildingCode: buildings.code,
        buildingName: buildings.name,
      })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(and(...conditions))
      .orderBy(asc(rooms.codeId))
      .limit(options.limit)
      .offset(options.offset);
    return rowsResult.map((row) => ({
      room: row.room,
      buildingCode: row.buildingCode,
      buildingName: row.buildingName,
    }));
  }

  async listByBuildingCode(
    buildingCode: string,
    tx?: DatabaseClient,
  ): Promise<RoomSearchResultItem[]> {
    const client = tx ?? this.db;
    const rowsResult = await client
      .select({
        room: rooms,
        buildingCode: buildings.code,
        buildingName: buildings.name,
      })
      .from(rooms)
      .innerJoin(buildings, eq(buildings.id, rooms.buildingId))
      .where(eq(buildings.code, buildingCode))
      .orderBy(asc(rooms.floorNumber), asc(rooms.codeId));
    return rowsResult.map((row) => ({
      room: row.room,
      buildingCode: row.buildingCode,
      buildingName: row.buildingName,
    }));
  }

  async updateMetadata(
    roomId: string,
    patch: {
      label?: string | null;
      category?: string | null;
      keywords?: readonly string[];
      accessible?: boolean | null;
    },
    existing: RoomRow,
    tx?: DatabaseClient,
  ): Promise<RoomRow | null> {
    const client = tx ?? this.db;
    const label = patch.label !== undefined ? patch.label : existing.label;
    const category = patch.category !== undefined ? patch.category : existing.category;
    const keywords = patch.keywords !== undefined ? [...patch.keywords] : (existing.keywords ?? []);
    const accessible = patch.accessible !== undefined ? patch.accessible : existing.accessible;
    const haystack = buildSearchHaystack({
      label,
      category,
      codeId: existing.codeId,
      keywords,
    });
    const [row] = await client
      .update(rooms)
      .set({
        label,
        category,
        keywords,
        accessible,
        searchHaystack: haystack,
        updatedAt: new Date(),
      })
      .where(eq(rooms.id, roomId))
      .returning();
    return row ?? null;
  }

  async countByBuilding(buildingId: string, tx?: DatabaseClient): Promise<number> {
    const client = tx ?? this.db;
    const [row] = await client
      .select({ count: sql<number>`count(*)::int` })
      .from(rooms)
      .where(eq(rooms.buildingId, buildingId));
    return row?.count ?? 0;
  }
}

function buildSearchHaystack(input: {
  label: string | null;
  category: string | null;
  codeId: string;
  keywords: readonly string[];
}): string {
  const parts: string[] = [];
  if (input.label) parts.push(input.label);
  if (input.category) parts.push(input.category);
  if (input.codeId) parts.push(input.codeId);
  if (input.keywords.length > 0) parts.push(input.keywords.join(' '));
  return parts.join(' ').toLowerCase();
}
