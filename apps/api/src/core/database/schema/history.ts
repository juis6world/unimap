import { sql } from 'drizzle-orm';
import { index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '@core/database/schema/users';

export const roomSearchHistory = pgTable(
  'room_search_history',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    query: text('query').notNull(),
    buildingCode: text('building_code'),
    categories: jsonb('categories')
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    resultCount: text('result_count'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    userCreatedAtIdx: index('room_search_history_user_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
    ),
  }),
);

export type RoomSearchHistoryRow = typeof roomSearchHistory.$inferSelect;
export type NewRoomSearchHistoryRow = typeof roomSearchHistory.$inferInsert;

export const pathHistory = pgTable(
  'path_history',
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
    totalDistance: text('total_distance'),
    floorsTraversed: jsonb('floors_traversed')
      .$type<number[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    userCreatedAtIdx: index('path_history_user_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
    ),
  }),
);

export type PathHistoryRow = typeof pathHistory.$inferSelect;
export type NewPathHistoryRow = typeof pathHistory.$inferInsert;
