import { sql } from 'drizzle-orm';
import { integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { buildings } from '@core/database/schema/buildings';

export const floors = pgTable(
  'floors',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    buildingId: uuid('building_id')
      .notNull()
      .references(() => buildings.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    name: text('name'),
    activeAssetId: uuid('active_asset_id'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    buildingNumberUniqueIdx: uniqueIndex('floors_building_number_unique_idx').on(
      table.buildingId,
      table.number,
    ),
  }),
);

export type FloorRow = typeof floors.$inferSelect;
export type NewFloorRow = typeof floors.$inferInsert;
