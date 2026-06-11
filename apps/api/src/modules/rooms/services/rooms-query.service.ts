import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ROOM_SEARCH_DEFAULT_LIMIT,
  ROOM_SEARCH_MAX_LIMIT,
} from '@modules/rooms/constants/rooms.constants';
import {
  RoomsRepository,
  type RoomSearchResultItem,
} from '@modules/rooms/repositories/rooms.repository';

export interface RoomSearchInput {
  readonly q?: string;
  readonly buildingCode?: string;
  readonly categories?: readonly string[];
  readonly limit?: number;
  readonly offset?: number;
}

export interface RoomDto {
  readonly id: string;
  readonly codeId: string;
  readonly buildingCode: string;
  readonly buildingName: string;
  readonly floorNumber: number;
  readonly label: string | null;
  readonly category: string | null;
  readonly keywords: readonly string[];
  readonly accessible: boolean | null;
  readonly primaryNodeId: string | null;
}

export type RoomDetailsDto = RoomDto;

export interface RoomSearchPage {
  readonly items: readonly RoomDto[];
  readonly limit: number;
  readonly offset: number;
}

/**
 * Search itself never writes history: suggestion fetches fire on every
 * debounced keystroke. Meaningful queries are recorded explicitly by the
 * client via POST /history/room-search on confirmation.
 */
@Injectable()
export class RoomsQueryService {
  constructor(private readonly roomsRepo: RoomsRepository) {}

  async search(input: RoomSearchInput): Promise<RoomSearchPage> {
    const limit = clamp(input.limit ?? ROOM_SEARCH_DEFAULT_LIMIT, 1, ROOM_SEARCH_MAX_LIMIT);
    const offset = Math.max(0, input.offset ?? 0);
    const items = await this.roomsRepo.search({
      q: input.q,
      buildingCode: input.buildingCode,
      categories: input.categories,
      liveOnly: true,
      limit,
      offset,
    });
    return {
      items: items.map(toRoomDto),
      limit,
      offset,
    };
  }

  async listCategoriesLive(): Promise<string[]> {
    return this.roomsRepo.listCategoriesLive();
  }

  async getRoomDetails(buildingCode: string, codeId: string): Promise<RoomDetailsDto> {
    const result = await this.roomsRepo.findByCode(buildingCode, codeId, { liveOnly: true });
    if (!result) {
      throw new NotFoundException(
        `Room "${codeId}" in building "${buildingCode}" not found or building not published`,
      );
    }
    return toRoomDto(result);
  }
}

function toRoomDto(item: RoomSearchResultItem): RoomDto {
  return {
    id: item.room.id,
    codeId: item.room.codeId,
    buildingCode: item.buildingCode,
    buildingName: item.buildingName,
    floorNumber: item.room.floorNumber,
    label: item.room.label,
    category: item.room.category,
    keywords: item.room.keywords ?? [],
    accessible: item.room.accessible,
    primaryNodeId: item.room.primaryNodeId,
  };
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, value));
}
