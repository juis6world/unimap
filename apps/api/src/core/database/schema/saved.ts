import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from '@core/database/schema/users';

/**
 * A user's bookmarked room ("Збереження" panel). Snapshots a few display
 * fields so the list renders without an extra room lookup, but `codeId` /
 * `buildingCode` remain the canonical references for navigation.
 */
export const savedRooms = pgTable(
  'saved_rooms',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    buildingCode: text('building_code').notNull(),
    codeId: text('code_id').notNull(),
    floorNumber: integer('floor_number'),
    label: text('label'),
    category: text('category'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    userRoomUniqueIdx: uniqueIndex('saved_rooms_user_room_unique_idx').on(
      table.userId,
      table.buildingCode,
      table.codeId,
    ),
    userCreatedAtIdx: index('saved_rooms_user_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
    ),
  }),
);

export type SavedRoomRow = typeof savedRooms.$inferSelect;
export type NewSavedRoomRow = typeof savedRooms.$inferInsert;

/** A user's bookmarked wayfinding route between two rooms. */
export const savedRoutes = pgTable(
  'saved_routes',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    buildingCode: text('building_code').notNull(),
    fromRoomCode: text('from_room_code').notNull(),
    toRoomCode: text('to_room_code').notNull(),
    fromLabel: text('from_label'),
    toLabel: text('to_label'),
    totalDistance: text('total_distance'),
    floorsTraversed: jsonb('floors_traversed')
      .$type<number[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    userRouteUniqueIdx: uniqueIndex('saved_routes_user_route_unique_idx').on(
      table.userId,
      table.buildingCode,
      table.fromRoomCode,
      table.toRoomCode,
    ),
    userCreatedAtIdx: index('saved_routes_user_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
    ),
  }),
);

export type SavedRouteRow = typeof savedRoutes.$inferSelect;
export type NewSavedRouteRow = typeof savedRoutes.$inferInsert;
