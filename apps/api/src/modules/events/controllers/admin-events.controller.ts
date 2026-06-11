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
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import { Roles } from '@core/auth/decorators/roles.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { ADMIN_EVENTS_ROUTE_PREFIX } from '@modules/events/constants/events.constants';
import { AdminCreateEventDto, AdminUpdateEventDto } from '@modules/events/dtos/admin-event.dto';
import { EventsService } from '@modules/events/services/events.service';

@Controller(ADMIN_EVENTS_ROUTE_PREFIX)
@Roles('admin')
export class AdminEventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async list(@Query('buildingCode') buildingCode?: string): Promise<unknown> {
    const items = await this.eventsService.listAll(buildingCode?.trim() || undefined);
    return { items };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() auth: AuthContext | undefined,
    @Body() dto: AdminCreateEventDto,
  ): Promise<unknown> {
    const adminId = requireAdminId(auth);
    return this.eventsService.createGlobal({
      adminId,
      title: dto.title,
      description: dto.description ?? null,
      buildingCode: dto.buildingCode,
      roomCodeId: dto.roomCodeId,
      floorNumber: dto.floorNumber ?? null,
      roomLabel: dto.roomLabel ?? null,
      startsAt: dto.startsAt,
      endsAt: dto.endsAt ?? null,
      isPublished: dto.isPublished,
    });
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateEventDto,
  ): Promise<unknown> {
    return this.eventsService.adminUpdate(id, {
      title: dto.title,
      description: dto.description,
      buildingCode: dto.buildingCode,
      roomCodeId: dto.roomCodeId,
      floorNumber: dto.floorNumber,
      roomLabel: dto.roomLabel,
      startsAt: dto.startsAt,
      endsAt: dto.endsAt,
      isPublished: dto.isPublished,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.eventsService.adminDelete(id);
  }
}

function requireAdminId(auth: AuthContext | undefined): string {
  if (!auth || auth.kind !== 'authenticated') {
    throw new ForbiddenException('Forbidden');
  }
  return auth.userId;
}
