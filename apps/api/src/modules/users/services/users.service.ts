import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { UserRole } from '@core/database/schema/enums';
import type { UserRow } from '@core/database/schema/users';
import { USERS_DEFAULT_ROLE, USERS_GUEST_ROLE } from '@modules/users/constants/users.constants';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import type { User, UserWithCredentials } from '@modules/users/types/user.types';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async createPendingUser(email: string, passwordHash: string): Promise<User> {
    const existing = await this.usersRepository.findByEmail(email);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const row = await this.usersRepository.insert({
      email,
      passwordHash,
      role: USERS_DEFAULT_ROLE,
      isAnonymous: false,
      emailVerifiedAt: null,
    });

    return UsersService.toDomain(row);
  }

  async createGuestUser(): Promise<User> {
    const row = await this.usersRepository.insert({
      email: null,
      passwordHash: null,
      role: USERS_GUEST_ROLE,
      isAnonymous: true,
      emailVerifiedAt: null,
    });

    return UsersService.toDomain(row);
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.usersRepository.findById(id);
    return row ? UsersService.toDomain(row) : null;
  }

  async requireById(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.usersRepository.findByEmail(email);
    return row ? UsersService.toDomain(row) : null;
  }

  async findByEmailWithCredentials(email: string): Promise<UserWithCredentials | null> {
    const row = await this.usersRepository.findByEmail(email);
    return row ? UsersService.toDomainWithCredentials(row) : null;
  }

  async markEmailVerified(id: string): Promise<User> {
    const row = await this.usersRepository.update(id, { emailVerifiedAt: new Date() });
    if (!row) {
      throw new NotFoundException('User not found');
    }
    return UsersService.toDomain(row);
  }

  async upgradeGuestToUser(id: string, email: string, passwordHash: string): Promise<User> {
    const existing = await this.usersRepository.findByEmail(email);
    if (existing && existing.id !== id) {
      throw new ConflictException('User with this email already exists');
    }

    const row = await this.usersRepository.update(id, {
      email,
      passwordHash,
      role: USERS_DEFAULT_ROLE,
      isAnonymous: false,
    });
    if (!row) {
      throw new NotFoundException('Guest user not found');
    }
    return UsersService.toDomain(row);
  }

  async listUsers(options: {
    limit: number;
    offset: number;
    search?: string;
  }): Promise<{ items: User[]; total: number }> {
    const [rows, total] = await Promise.all([
      this.usersRepository.list(options),
      this.usersRepository.count(options.search),
    ]);
    return { items: rows.map((row) => UsersService.toDomain(row)), total };
  }

  async setRole(id: string, role: UserRole): Promise<User> {
    const row = await this.usersRepository.setRole(id, role);
    if (!row) {
      throw new NotFoundException('User not found');
    }
    return UsersService.toDomain(row);
  }

  async deleteUser(id: string): Promise<void> {
    const ok = await this.usersRepository.deleteById(id);
    if (!ok) {
      throw new NotFoundException('User not found');
    }
  }

  private static toDomain(row: UserRow): User {
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      isAnonymous: row.isAnonymous,
      emailVerifiedAt: row.emailVerifiedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private static toDomainWithCredentials(row: UserRow): UserWithCredentials {
    return {
      ...UsersService.toDomain(row),
      passwordHash: row.passwordHash,
    };
  }
}
