import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { buildings } from '@core/database/schema/buildings';
import { floors } from '@core/database/schema/floors';

export const rooms = pgTable(
  'rooms',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    buildingId: uuid('building_id')
      .notNull()
      .references(() => buildings.id, { onDelete: 'cascade' }),
    floorId: uuid('floor_id')
      .notNull()
      .references(() => floors.id, { onDelete: 'cascade' }),
    codeId: text('code_id').notNull(),
    floorNumber: integer('floor_number').notNull(),
    label: text('label'),
    category: text('category'),
    keywords: jsonb('keywords')
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    accessible: boolean('accessible'),
    primaryNodeId: text('primary_node_id'),
    searchHaystack: text('search_haystack').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    buildingCodeUniqueIdx: uniqueIndex('rooms_building_code_unique_idx').on(
      table.buildingId,
      table.codeId,
    ),
    floorIdx: index('rooms_floor_idx').on(table.floorId),
    categoryIdx: index('rooms_category_idx').on(table.category),
    buildingFloorNumberIdx: index('rooms_building_floor_number_idx').on(
      table.buildingId,
      table.floorNumber,
    ),
  }),
);

export type RoomRow = typeof rooms.$inferSelect;
export type NewRoomRow = typeof rooms.$inferInsert;
