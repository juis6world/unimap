import { Injectable } from '@nestjs/common';
import type { SavedRoomRow, SavedRouteRow } from '@core/database/schema/saved';
import { SavedRoomsRepository } from '@modules/saved/repositories/saved-rooms.repository';
import { SavedRoutesRepository } from '@modules/saved/repositories/saved-routes.repository';

export interface SaveRoomInput {
  readonly userId: string;
  readonly buildingCode: string;
  readonly codeId: string;
  readonly floorNumber?: number;
  readonly label?: string | null;
  readonly category?: string | null;
}

export interface SaveRouteInput {
  readonly userId: string;
  readonly buildingCode: string;
  readonly fromRoomCode: string;
  readonly toRoomCode: string;
  readonly fromLabel?: string | null;
  readonly toLabel?: string | null;
  readonly totalDistance?: number;
  readonly floorsTraversed?: number[];
}

@Injectable()
export class SavedService {
  constructor(
    private readonly roomsRepo: SavedRoomsRepository,
    private readonly routesRepo: SavedRoutesRepository,
  ) {}

  saveRoom(input: SaveRoomInput): Promise<SavedRoomRow> {
    return this.roomsRepo.upsert({
      userId: input.userId,
      buildingCode: input.buildingCode,
      codeId: input.codeId,
      floorNumber: input.floorNumber ?? null,
      label: input.label ?? null,
      category: input.category ?? null,
    });
  }

  listRooms(userId: string): Promise<SavedRoomRow[]> {
    return this.roomsRepo.listByUser(userId);
  }

  deleteRoom(userId: string, id: string): Promise<boolean> {
    return this.roomsRepo.deleteById(userId, id);
  }

  saveRoute(input: SaveRouteInput): Promise<SavedRouteRow> {
    return this.routesRepo.upsert({
      userId: input.userId,
      buildingCode: input.buildingCode,
      fromRoomCode: input.fromRoomCode,
      toRoomCode: input.toRoomCode,
      fromLabel: input.fromLabel ?? null,
      toLabel: input.toLabel ?? null,
      totalDistance: input.totalDistance !== undefined ? String(input.totalDistance) : null,
      floorsTraversed: input.floorsTraversed ?? [],
    });
  }

  listRoutes(userId: string): Promise<SavedRouteRow[]> {
    return this.routesRepo.listByUser(userId);
  }

  deleteRoute(userId: string, id: string): Promise<boolean> {
    return this.routesRepo.deleteById(userId, id);
  }
}
