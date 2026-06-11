import { sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { eventScopeEnum } from '@core/database/schema/enums';
import { users } from '@core/database/schema/users';

/**
 * University events. Each event is pinned to a specific room so the map can
 * focus the auditorium it belongs to.
 *  - `scope = 'global'`  -> created by an admin, visible to everyone when
 *    `isPublished` is true.
 *  - `scope = 'personal'` -> created by a registered user, visible only to its
 *    owner (`createdById`).
 */
export const events = pgTable(
  'events',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: text('title').notNull(),
    description: text('description'),
    scope: eventScopeEnum('scope').notNull().default('personal'),
    isPublished: boolean('is_published').notNull().default(false),
    createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'cascade' }),
    buildingCode: text('building_code').notNull(),
    roomCodeId: text('room_code_id').notNull(),
    floorNumber: integer('floor_number'),
    roomLabel: text('room_label'),
    startsAt: timestamp('starts_at', { withTimezone: true, mode: 'date' }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true, mode: 'date' }),
    coverS3Key: text('cover_s3_key'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    startsAtIdx: index('events_starts_at_idx').on(table.startsAt),
    scopePublishedIdx: index('events_scope_published_idx').on(table.scope, table.isPublished),
    createdByIdx: index('events_created_by_idx').on(table.createdById),
    buildingIdx: index('events_building_idx').on(table.buildingCode),
  }),
);

export type EventRow = typeof events.$inferSelect;
export type NewEventRow = typeof events.$inferInsert;
