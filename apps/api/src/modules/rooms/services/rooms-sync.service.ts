import { Injectable } from '@nestjs/common';
import type { DatabaseClient } from '@core/database/database.types';
import { RoomsRepository } from '@modules/rooms/repositories/rooms.repository';
import type { FloorGraph } from '@modules/maps/types/graph.types';

export interface SyncFloorInput {
  readonly buildingId: string;
  readonly floorId: string;
  readonly floorNumber: number;
  readonly graph: FloorGraph;
  readonly tx: DatabaseClient;
}

export interface SyncFloorResult {
  readonly upserted: number;
  readonly removed: number;
}

@Injectable()
export class RoomsSyncService {
  constructor(private readonly roomsRepo: RoomsRepository) {}

  async syncFloor(input: SyncFloorInput): Promise<SyncFloorResult> {
    const { buildingId, floorId, floorNumber, graph, tx } = input;
    const codes: string[] = [];
    for (const room of graph.rooms) {
      await this.roomsRepo.upsertByBuildingAndCode(
        {
          buildingId,
          floorId,
          floorNumber,
          codeId: room.id,
          label: room.label ?? null,
          category: room.category ?? null,
          keywords: room.keywords ?? [],
          accessible: room.accessible ?? null,
          primaryNodeId: room.primaryNodeId ?? null,
        },
        tx,
      );
      codes.push(room.id);
    }
    const removed = await this.roomsRepo.deleteByFloorExceptCodes(floorId, codes, tx);
    return { upserted: codes.length, removed };
  }
}
