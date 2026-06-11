import { Injectable, Logger } from '@nestjs/common';
import { EnvService } from '@core/config/env.service';
import { PathHistoryRepository } from '@modules/history/repositories/path-history.repository';
import { RoomSearchHistoryRepository } from '@modules/history/repositories/room-search-history.repository';
import type { PathHistoryRow, RoomSearchHistoryRow } from '@core/database/schema/history';

export interface RecordRoomSearchInput {
  readonly userId: string;
  readonly query: string;
  readonly buildingCode?: string;
  readonly categories?: readonly string[];
  readonly resultCount?: number;
}

export interface RecordPathQueryInput {
  readonly userId: string;
  readonly buildingCode: string;
  readonly fromRoomCode: string;
  readonly toRoomCode: string;
  readonly totalDistance?: number;
  readonly floorsTraversed?: readonly number[];
}

export type EnrichedPathHistoryRow = PathHistoryRow & {
  readonly fromLabel: string | null;
  readonly toLabel: string | null;
};

@Injectable()
export class HistoryService {
  private readonly logger = new Logger(HistoryService.name);
  private readonly maxPerUser: number;

  constructor(
    private readonly searchRepo: RoomSearchHistoryRepository,
    private readonly pathRepo: PathHistoryRepository,
    private readonly envService: EnvService,
  ) {
    this.maxPerUser = envService.get('HISTORY_MAX_PER_USER');
  }

  async recordRoomSearch(input: RecordRoomSearchInput): Promise<void> {
    try {
      await this.searchRepo.insert({
        userId: input.userId,
        query: input.query,
        buildingCode: input.buildingCode ?? null,
        categories: input.categories ? [...input.categories] : [],
        resultCount: input.resultCount !== undefined ? String(input.resultCount) : null,
      });
      await this.searchRepo.truncateExceedingForUser(input.userId, this.maxPerUser);
    } catch (error) {
      this.logger.warn(`recordRoomSearch failed for user ${input.userId}: ${describe(error)}`);
    }
  }

  async recordPathQuery(input: RecordPathQueryInput): Promise<void> {
    try {
      await this.pathRepo.insert({
        userId: input.userId,
        buildingCode: input.buildingCode,
        fromRoomCode: input.fromRoomCode,
        toRoomCode: input.toRoomCode,
        totalDistance: input.totalDistance !== undefined ? String(input.totalDistance) : null,
        floorsTraversed: input.floorsTraversed ? [...input.floorsTraversed] : [],
      });
      await this.pathRepo.truncateExceedingForUser(input.userId, this.maxPerUser);
    } catch (error) {
      this.logger.warn(`recordPathQuery failed for user ${input.userId}: ${describe(error)}`);
    }
  }

  listRoomSearch(userId: string, limit?: number): Promise<RoomSearchHistoryRow[]> {
    const safeLimit = clampLimit(limit, this.maxPerUser);
    return this.searchRepo.listByUser(userId, safeLimit);
  }

  /** Path history enriched with room labels (resolved at read time). */
  async listPath(userId: string, limit?: number): Promise<EnrichedPathHistoryRow[]> {
    const safeLimit = clampLimit(limit, this.maxPerUser);
    const rows = await this.pathRepo.listByUser(userId, safeLimit);
    const labels = await this.pathRepo.resolveRoomLabels(
      rows.flatMap((row) => [
        { buildingCode: row.buildingCode, codeId: row.fromRoomCode },
        { buildingCode: row.buildingCode, codeId: row.toRoomCode },
      ]),
    );
    return rows.map((row) => ({
      ...row,
      fromLabel: labels.get(`${row.buildingCode}|${row.fromRoomCode}`) ?? null,
      toLabel: labels.get(`${row.buildingCode}|${row.toRoomCode}`) ?? null,
    }));
  }

  deleteRoomSearch(userId: string, id: string): Promise<boolean> {
    return this.searchRepo.deleteByIdForUser(userId, id);
  }

  deletePath(userId: string, id: string): Promise<boolean> {
    return this.pathRepo.deleteByIdForUser(userId, id);
  }

  clearRoomSearch(userId: string): Promise<number> {
    return this.searchRepo.clearAllForUser(userId);
  }

  clearPath(userId: string): Promise<number> {
    return this.pathRepo.clearAllForUser(userId);
  }
}

function clampLimit(limit: number | undefined, max: number): number {
  if (limit === undefined || Number.isNaN(limit)) {
    return max;
  }
  if (limit < 1) {
    return 1;
  }
  if (limit > max) {
    return max;
  }
  return Math.floor(limit);
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
