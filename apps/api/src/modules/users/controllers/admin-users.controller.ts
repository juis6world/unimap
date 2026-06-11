import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import { Roles } from '@core/auth/decorators/roles.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import type { User } from '@modules/users/types/user.types';
import { SetRoleDto } from '@modules/users/dtos/set-role.dto';
import { UsersService } from '@modules/users/services/users.service';

@Controller('admin/users')
@Roles('admin')
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async list(
    @Query('limit') rawLimit?: string,
    @Query('offset') rawOffset?: string,
    @Query('search') search?: string,
  ): Promise<unknown> {
    const limit = clamp(parseInt(rawLimit ?? '', 10), 1, 200, 50);
    const offset = Math.max(0, parseInt(rawOffset ?? '', 10) || 0);
    const { items, total } = await this.usersService.listUsers({
      limit,
      offset,
      search: search?.trim() || undefined,
    });
    return { items: items.map(toUserDto), total, limit, offset };
  }

  @Patch(':id/role')
  async setRole(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SetRoleDto): Promise<unknown> {
    const user = await this.usersService.setRole(id, dto.role);
    return toUserDto(user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() auth: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    if (auth && auth.kind === 'authenticated' && auth.userId === id) {
      throw new ForbiddenException('You cannot delete your own account');
    }
    await this.usersService.deleteUser(id);
  }
}

function toUserDto(user: User): unknown {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isAnonymous: user.isAnonymous,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, value));
}
