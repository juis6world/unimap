import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gt, gte, isNotNull, lte, or, type SQL } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import { type EventRow, type NewEventRow, events } from '@core/database/schema/events';

export interface VisibleEventsFilter {
  /** When set, also include this user's personal events. */
  readonly userId?: string | null;
  readonly buildingCode?: string;
  /** Only events that have not finished yet (relative to `now`). */
  readonly upcomingOnly?: boolean;
  readonly now?: Date;
  readonly limit?: number;
}

@Injectable()
export class EventsRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewEventRow): Promise<EventRow> {
    const [row] = await this.db.insert(events).values(values).returning();
    if (!row) {
      throw new Error('EventsRepository.insert returned no row');
    }
    return row;
  }

  async findById(id: string): Promise<EventRow | null> {
    const [row] = await this.db.select().from(events).where(eq(events.id, id)).limit(1);
    return row ?? null;
  }

  async update(id: string, patch: Partial<NewEventRow>): Promise<EventRow | null> {
    const [row] = await this.db
      .update(events)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return row ?? null;
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.db
      .delete(events)
      .where(eq(events.id, id))
      .returning({ id: events.id });
    return result.length > 0;
  }

  private visibilityCondition(userId?: string | null): SQL {
    const globalPublished = and(eq(events.scope, 'global'), eq(events.isPublished, true));
    if (userId) {
      return or(globalPublished, eq(events.createdById, userId))!;
    }
    return globalPublished!;
  }

  async listVisible(filter: VisibleEventsFilter): Promise<EventRow[]> {
    const now = filter.now ?? new Date();
    const conditions: SQL[] = [this.visibilityCondition(filter.userId)];
    if (filter.buildingCode) {
      conditions.push(eq(events.buildingCode, filter.buildingCode));
    }
    if (filter.upcomingOnly) {
      conditions.push(gte(events.startsAt, now));
    }
    return this.db
      .select()
      .from(events)
      .where(and(...conditions))
      .orderBy(asc(events.startsAt))
      .limit(filter.limit ?? 100);
  }

  /**
   * The event most relevant "right now": an ongoing event that finishes the
   * soonest; otherwise the nearest upcoming one; otherwise null.
   */
  async findNextUpcoming(userId: string | null | undefined, now: Date): Promise<EventRow | null> {
    const [ongoing] = await this.db
      .select()
      .from(events)
      .where(
        and(
          this.visibilityCondition(userId),
          lte(events.startsAt, now),
          isNotNull(events.endsAt),
          gt(events.endsAt, now),
        ),
      )
      .orderBy(asc(events.endsAt))
      .limit(1);
    if (ongoing) return ongoing;

    const [upcoming] = await this.db
      .select()
      .from(events)
      .where(and(this.visibilityCondition(userId), gte(events.startsAt, now)))
      .orderBy(asc(events.startsAt))
      .limit(1);
    return upcoming ?? null;
  }

  /** Admin listing (no visibility restriction). */
  async listAll(filter: { buildingCode?: string; limit?: number }): Promise<EventRow[]> {
    const conditions: SQL[] = [];
    if (filter.buildingCode) {
      conditions.push(eq(events.buildingCode, filter.buildingCode));
    }
    return this.db
      .select()
      .from(events)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(events.startsAt))
      .limit(filter.limit ?? 200);
  }
}
