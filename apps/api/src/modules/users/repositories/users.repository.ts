import { Inject, Injectable } from '@nestjs/common';
import { desc, eq, ilike, sql, type SQL } from 'drizzle-orm';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import type { UserRole } from '@core/database/schema/enums';
import { type NewUserRow, type UserRow, users } from '@core/database/schema/users';

export type UserUpdate = Partial<
  Pick<UserRow, 'email' | 'passwordHash' | 'role' | 'isAnonymous' | 'emailVerifiedAt'>
>;

@Injectable()
export class UsersRepository {
  constructor(@Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient) {}

  async insert(values: NewUserRow): Promise<UserRow> {
    const [row] = await this.db.insert(users).values(values).returning();
    if (!row) {
      throw new Error('UsersRepository.insert returned no row');
    }
    return row;
  }

  async findById(id: string): Promise<UserRow | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ?? null;
  }

  async findByEmail(email: string): Promise<UserRow | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return row ?? null;
  }

  async update(id: string, patch: UserUpdate): Promise<UserRow | null> {
    const [row] = await this.db
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return row ?? null;
  }

  async list(options: { limit: number; offset: number; search?: string }): Promise<UserRow[]> {
    const condition: SQL | undefined = options.search
      ? ilike(users.email, `%${options.search.toLowerCase()}%`)
      : undefined;
    return this.db
      .select()
      .from(users)
      .where(condition)
      .orderBy(desc(users.createdAt))
      .limit(options.limit)
      .offset(options.offset);
  }

  async count(search?: string): Promise<number> {
    const condition: SQL | undefined = search
      ? ilike(users.email, `%${search.toLowerCase()}%`)
      : undefined;
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(condition);
    return row?.count ?? 0;
  }

  async setRole(id: string, role: UserRole): Promise<UserRow | null> {
    const [row] = await this.db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return row ?? null;
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
    return result.length > 0;
  }
}
