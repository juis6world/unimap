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
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { EVENTS_ROUTE_PREFIX } from '@modules/events/constants/events.constants';
import { CreateEventDto } from '@modules/events/dtos/create-event.dto';
import { UpdateEventDto } from '@modules/events/dtos/update-event.dto';
import { EventsService } from '@modules/events/services/events.service';

@Controller(EVENTS_ROUTE_PREFIX)
@AllowGuest()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async list(
    @CurrentUser() auth: AuthContext | undefined,
    @Query('buildingCode') buildingCode?: string,
    @Query('upcoming') upcoming?: string,
  ): Promise<unknown> {
    const userId = currentUserId(auth);
    const items = await this.eventsService.listVisible({
      userId,
      buildingCode: buildingCode?.trim() || undefined,
      upcomingOnly: upcoming === 'true',
    });
    return { items };
  }

  @Get('upcoming')
  async upcoming(@CurrentUser() auth: AuthContext | undefined): Promise<unknown> {
    const userId = currentUserId(auth);
    const event = await this.eventsService.nextUpcoming(userId);
    return { event };
  }

  @Get(':id')
  async detail(
    @CurrentUser() auth: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<unknown> {
    const userId = currentUserId(auth);
    return this.eventsService.getVisible(id, userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() auth: AuthContext | undefined,
    @Body() dto: CreateEventDto,
  ): Promise<unknown> {
    const userId = requireRegisteredUser(auth);
    return this.eventsService.createPersonal({
      userId,
      title: dto.title,
      description: dto.description ?? null,
      buildingCode: dto.buildingCode,
      roomCodeId: dto.roomCodeId,
      floorNumber: dto.floorNumber ?? null,
      roomLabel: dto.roomLabel ?? null,
      startsAt: dto.startsAt,
      endsAt: dto.endsAt ?? null,
    });
  }

  @Patch(':id')
  async update(
    @CurrentUser() auth: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<unknown> {
    const userId = requireRegisteredUser(auth);
    return this.eventsService.updatePersonal(id, userId, {
      title: dto.title,
      description: dto.description,
      buildingCode: dto.buildingCode,
      roomCodeId: dto.roomCodeId,
      floorNumber: dto.floorNumber,
      roomLabel: dto.roomLabel,
      startsAt: dto.startsAt,
      endsAt: dto.endsAt,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() auth: AuthContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const userId = requireRegisteredUser(auth);
    await this.eventsService.deletePersonal(id, userId);
  }
}

function currentUserId(auth: AuthContext | undefined): string | null {
  return auth && auth.kind === 'authenticated' ? auth.userId : null;
}

function requireRegisteredUser(auth: AuthContext | undefined): string {
  if (!auth || auth.kind !== 'authenticated' || auth.role === 'guest') {
    throw new ForbiddenException('Only registered users can manage custom events');
  }
  return auth.userId;
}
