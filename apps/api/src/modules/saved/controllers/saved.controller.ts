import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import type { SavedRoomRow, SavedRouteRow } from '@core/database/schema/saved';
import { SAVED_ROUTE_PREFIX } from '@modules/saved/constants/saved.constants';
import { SaveRoomDto } from '@modules/saved/dtos/save-room.dto';
import { SaveRouteDto } from '@modules/saved/dtos/save-route.dto';
import { SavedService } from '@modules/saved/services/saved.service';

@Controller(SAVED_ROUTE_PREFIX)
@AllowGuest()
export class SavedController {
  constructor(private readonly savedService: SavedService) {}

  @Get('rooms')
  async listRooms(@CurrentUser() auth: AuthContext | undefined): Promise<unknown> {
    const userId = requireUserId(auth);
    const items = await this.savedService.listRooms(userId);
    return { items: items.map(toSavedRoom) };
  }

  @Post('rooms')
  @HttpCode(HttpStatus.CREATED)
  async saveRoom(
    @CurrentUser() auth: AuthContext | undefined,
    @Body() dto: SaveRoomDto,
  ): Promise<unknown> {
    const userId = requireUserId(auth);
    const row = await this.savedService.saveRoom({
      userId,
      buildingCode: dto.buildingCode,
      codeId: dto.codeId,
      floorNumber: dto.floorNumber,
      label: dto.label ?? null,
      category: dto.category ?? null,
    });
    return toSavedRoom(row);
  }

  @Delete('rooms/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteRoom(
    @CurrentUser() auth: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const userId = requireUserId(auth);
    const ok = await this.savedService.deleteRoom(userId, id);
    if (!ok) {
      throw new NotFoundException(`Saved room ${id} not found`);
    }
  }

  @Get('routes')
  async listRoutes(@CurrentUser() auth: AuthContext | undefined): Promise<unknown> {
    const userId = requireUserId(auth);
    const items = await this.savedService.listRoutes(userId);
    return { items: items.map(toSavedRoute) };
  }

  @Post('routes')
  @HttpCode(HttpStatus.CREATED)
  async saveRoute(
    @CurrentUser() auth: AuthContext | undefined,
    @Body() dto: SaveRouteDto,
  ): Promise<unknown> {
    const userId = requireUserId(auth);
    const row = await this.savedService.saveRoute({
      userId,
      buildingCode: dto.buildingCode,
      fromRoomCode: dto.fromRoomCode,
      toRoomCode: dto.toRoomCode,
      fromLabel: dto.fromLabel ?? null,
      toLabel: dto.toLabel ?? null,
      totalDistance: dto.totalDistance,
      floorsTraversed: dto.floorsTraversed,
    });
    return toSavedRoute(row);
  }

  @Delete('routes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteRoute(
    @CurrentUser() auth: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const userId = requireUserId(auth);
    const ok = await this.savedService.deleteRoute(userId, id);
    if (!ok) {
      throw new NotFoundException(`Saved route ${id} not found`);
    }
  }
}

function requireUserId(auth: AuthContext | undefined): string {
  if (!auth || auth.kind !== 'authenticated') {
    throw new ForbiddenException('Saving requires an authenticated session');
  }
  return auth.userId;
}

function toSavedRoom(row: SavedRoomRow): unknown {
  return {
    id: row.id,
    buildingCode: row.buildingCode,
    codeId: row.codeId,
    floorNumber: row.floorNumber,
    label: row.label,
    category: row.category,
    createdAt: row.createdAt.toISOString(),
  };
}

function toSavedRoute(row: SavedRouteRow): unknown {
  return {
    id: row.id,
    buildingCode: row.buildingCode,
    fromRoomCode: row.fromRoomCode,
    toRoomCode: row.toRoomCode,
    fromLabel: row.fromLabel,
    toLabel: row.toLabel,
    totalDistance: row.totalDistance === null ? null : Number(row.totalDistance),
    floorsTraversed: row.floorsTraversed,
    createdAt: row.createdAt.toISOString(),
  };
}
