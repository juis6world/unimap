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
  Query,
} from '@nestjs/common';
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { RecordRoomSearchDto } from '@modules/history/dtos/record-room-search.dto';
import { HistoryService } from '@modules/history/services/history.service';

@Controller('history')
@AllowGuest()
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get('room-search')
  async listRoomSearch(
    @CurrentUser() authContext: AuthContext | undefined,
    @Query('limit') rawLimit?: string,
  ): Promise<unknown> {
    const userId = requireUserId(authContext);
    const limit = parseLimit(rawLimit);
    const items = await this.historyService.listRoomSearch(userId, limit);
    return {
      items: items.map((row) => ({
        id: row.id,
        query: row.query,
        buildingCode: row.buildingCode,
        categories: row.categories,
        resultCount: row.resultCount === null ? null : Number(row.resultCount),
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Explicitly record a confirmed, meaningful search query. The search
   * endpoint itself never records (it fires on every debounced keystroke).
   */
  @Post('room-search')
  @HttpCode(HttpStatus.CREATED)
  async recordRoomSearch(
    @CurrentUser() authContext: AuthContext | undefined,
    @Body() dto: RecordRoomSearchDto,
  ): Promise<{ status: 'ok' }> {
    const userId = requireUserId(authContext);
    await this.historyService.recordRoomSearch({
      userId,
      query: dto.query,
      buildingCode: dto.buildingCode,
    });
    return { status: 'ok' };
  }

  @Get('path')
  async listPath(
    @CurrentUser() authContext: AuthContext | undefined,
    @Query('limit') rawLimit?: string,
  ): Promise<unknown> {
    const userId = requireUserId(authContext);
    const limit = parseLimit(rawLimit);
    const items = await this.historyService.listPath(userId, limit);
    return {
      items: items.map((row) => ({
        id: row.id,
        buildingCode: row.buildingCode,
        fromRoomCode: row.fromRoomCode,
        toRoomCode: row.toRoomCode,
        fromLabel: row.fromLabel,
        toLabel: row.toLabel,
        totalDistance: row.totalDistance === null ? null : Number(row.totalDistance),
        floorsTraversed: row.floorsTraversed,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  @Delete('room-search/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteRoomSearch(
    @CurrentUser() authContext: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const userId = requireUserId(authContext);
    const ok = await this.historyService.deleteRoomSearch(userId, id);
    if (!ok) {
      throw new NotFoundException(`Room search history entry ${id} not found`);
    }
  }

  @Delete('path/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePath(
    @CurrentUser() authContext: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const userId = requireUserId(authContext);
    const ok = await this.historyService.deletePath(userId, id);
    if (!ok) {
      throw new NotFoundException(`Path history entry ${id} not found`);
    }
  }

  @Delete('room-search')
  @HttpCode(HttpStatus.NO_CONTENT)
  async clearRoomSearch(@CurrentUser() authContext: AuthContext | undefined): Promise<void> {
    const userId = requireUserId(authContext);
    await this.historyService.clearRoomSearch(userId);
  }

  @Delete('path')
  @HttpCode(HttpStatus.NO_CONTENT)
  async clearPath(@CurrentUser() authContext: AuthContext | undefined): Promise<void> {
    const userId = requireUserId(authContext);
    await this.historyService.clearPath(userId);
  }
}

function requireUserId(authContext: AuthContext | undefined): string {
  if (!authContext || authContext.kind !== 'authenticated') {
    throw new ForbiddenException(
      'History requires an authenticated session (use POST /api/auth/guest first)',
    );
  }
  return authContext.userId;
}

function parseLimit(raw: string | undefined): number | undefined {
  if (!raw) {
    return undefined;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}
