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
import { floors } from '@core/database/schema/floors';
import { users } from '@core/database/schema/users';

export const mapAssets = pgTable(
  'map_assets',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    floorId: uuid('floor_id')
      .notNull()
      .references(() => floors.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    sha256: text('sha256').notNull(),
    s3Key: text('s3_key').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    nodesCount: integer('nodes_count').notNull(),
    edgesCount: integer('edges_count').notNull(),
    roomsCount: integer('rooms_count').notNull(),
    graphJson: jsonb('graph_json').notNull(),
    uploadedById: uuid('uploaded_by_id').references(() => users.id, { onDelete: 'set null' }),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    floorVersionUniqueIdx: uniqueIndex('map_assets_floor_version_unique_idx').on(
      table.floorId,
      table.version,
    ),
    floorShaUniqueIdx: uniqueIndex('map_assets_floor_sha_unique_idx').on(
      table.floorId,
      table.sha256,
    ),
    floorIdx: index('map_assets_floor_idx').on(table.floorId),
  }),
);

export type MapAssetRow = typeof mapAssets.$inferSelect;
export type NewMapAssetRow = typeof mapAssets.$inferInsert;
