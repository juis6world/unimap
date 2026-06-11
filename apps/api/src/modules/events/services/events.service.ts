import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { EventRow } from '@core/database/schema/events';
import { EventsRepository } from '@modules/events/repositories/events.repository';

export interface EventDto {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly scope: 'global' | 'personal';
  readonly isPublished: boolean;
  readonly isOwner: boolean;
  readonly buildingCode: string;
  readonly roomCodeId: string;
  readonly floorNumber: number | null;
  readonly roomLabel: string | null;
  readonly startsAt: string;
  readonly endsAt: string | null;
  readonly createdAt: string;
}

export interface CreatePersonalEventInput {
  readonly userId: string;
  readonly title: string;
  readonly description?: string | null;
  readonly buildingCode: string;
  readonly roomCodeId: string;
  readonly floorNumber?: number | null;
  readonly roomLabel?: string | null;
  readonly startsAt: Date;
  readonly endsAt?: Date | null;
}

export interface CreateGlobalEventInput extends Omit<CreatePersonalEventInput, 'userId'> {
  readonly adminId: string;
  readonly isPublished?: boolean;
}

@Injectable()
export class EventsService {
  constructor(private readonly repo: EventsRepository) {}

  async listVisible(params: {
    userId?: string | null;
    buildingCode?: string;
    upcomingOnly?: boolean;
  }): Promise<EventDto[]> {
    const rows = await this.repo.listVisible({
      userId: params.userId,
      buildingCode: params.buildingCode,
      upcomingOnly: params.upcomingOnly,
    });
    return rows.map((row) => toEventDto(row, params.userId ?? null));
  }

  async nextUpcoming(userId?: string | null): Promise<EventDto | null> {
    const row = await this.repo.findNextUpcoming(userId, new Date());
    return row ? toEventDto(row, userId ?? null) : null;
  }

  async getVisible(id: string, userId?: string | null): Promise<EventDto> {
    const row = await this.repo.findById(id);
    if (!row || !isVisible(row, userId ?? null)) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return toEventDto(row, userId ?? null);
  }

  async createPersonal(input: CreatePersonalEventInput): Promise<EventDto> {
    const row = await this.repo.insert({
      title: input.title,
      description: input.description ?? null,
      scope: 'personal',
      isPublished: true,
      createdById: input.userId,
      buildingCode: input.buildingCode,
      roomCodeId: input.roomCodeId,
      floorNumber: input.floorNumber ?? null,
      roomLabel: input.roomLabel ?? null,
      startsAt: input.startsAt,
      endsAt: input.endsAt ?? null,
    });
    return toEventDto(row, input.userId);
  }

  async updatePersonal(
    id: string,
    userId: string,
    patch: Partial<CreatePersonalEventInput>,
  ): Promise<EventDto> {
    const row = await this.repo.findById(id);
    if (!row) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    if (row.scope !== 'personal' || row.createdById !== userId) {
      throw new ForbiddenException('You can only edit your own events');
    }
    const updated = await this.repo.update(id, {
      title: patch.title,
      description: patch.description,
      buildingCode: patch.buildingCode,
      roomCodeId: patch.roomCodeId,
      floorNumber: patch.floorNumber,
      roomLabel: patch.roomLabel,
      startsAt: patch.startsAt,
      endsAt: patch.endsAt,
    });
    return toEventDto(updated ?? row, userId);
  }

  async deletePersonal(id: string, userId: string): Promise<void> {
    const row = await this.repo.findById(id);
    if (!row) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    if (row.scope !== 'personal' || row.createdById !== userId) {
      throw new ForbiddenException('You can only delete your own events');
    }
    await this.repo.deleteById(id);
  }

  // --- Admin operations (global events) ---

  async listAll(buildingCode?: string): Promise<EventDto[]> {
    const rows = await this.repo.listAll({ buildingCode });
    return rows.map((row) => toEventDto(row, null));
  }

  async createGlobal(input: CreateGlobalEventInput): Promise<EventDto> {
    const row = await this.repo.insert({
      title: input.title,
      description: input.description ?? null,
      scope: 'global',
      isPublished: input.isPublished ?? false,
      createdById: input.adminId,
      buildingCode: input.buildingCode,
      roomCodeId: input.roomCodeId,
      floorNumber: input.floorNumber ?? null,
      roomLabel: input.roomLabel ?? null,
      startsAt: input.startsAt,
      endsAt: input.endsAt ?? null,
    });
    return toEventDto(row, null);
  }

  async adminUpdate(
    id: string,
    patch: Partial<CreateGlobalEventInput> & { isPublished?: boolean },
  ): Promise<EventDto> {
    const row = await this.repo.findById(id);
    if (!row) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    const updated = await this.repo.update(id, {
      title: patch.title,
      description: patch.description,
      buildingCode: patch.buildingCode,
      roomCodeId: patch.roomCodeId,
      floorNumber: patch.floorNumber,
      roomLabel: patch.roomLabel,
      startsAt: patch.startsAt,
      endsAt: patch.endsAt,
      isPublished: patch.isPublished,
    });
    return toEventDto(updated ?? row, null);
  }

  async adminDelete(id: string): Promise<void> {
    const ok = await this.repo.deleteById(id);
    if (!ok) {
      throw new NotFoundException(`Event ${id} not found`);
    }
  }
}

function isVisible(row: EventRow, userId: string | null): boolean {
  if (row.scope === 'global' && row.isPublished) {
    return true;
  }
  return Boolean(userId) && row.createdById === userId;
}

function toEventDto(row: EventRow, viewerId: string | null): EventDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    scope: row.scope,
    isPublished: row.isPublished,
    isOwner: Boolean(viewerId) && row.createdById === viewerId,
    buildingCode: row.buildingCode,
    roomCodeId: row.roomCodeId,
    floorNumber: row.floorNumber,
    roomLabel: row.roomLabel,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}
