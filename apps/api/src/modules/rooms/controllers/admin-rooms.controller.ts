import { Body, Controller, Get, NotFoundException, Param, Patch } from '@nestjs/common';
import { Roles } from '@core/auth/decorators/roles.decorator';
import { ADMIN_ROOMS_ROUTE_PREFIX } from '@modules/rooms/constants/rooms.constants';
import { UpdateRoomMetadataDto } from '@modules/rooms/dtos/update-room-metadata.dto';
import { RoomsRepository } from '@modules/rooms/repositories/rooms.repository';

@Controller(ADMIN_ROOMS_ROUTE_PREFIX)
@Roles('admin')
export class AdminRoomsController {
  constructor(private readonly roomsRepo: RoomsRepository) {}

  @Get(':buildingCode')
  async listRooms(@Param('buildingCode') buildingCode: string): Promise<unknown> {
    const items = await this.roomsRepo.listByBuildingCode(buildingCode);
    return {
      items: items.map((item) => ({
        id: item.room.id,
        codeId: item.room.codeId,
        buildingCode: item.buildingCode,
        floorNumber: item.room.floorNumber,
        label: item.room.label,
        category: item.room.category,
        keywords: item.room.keywords ?? [],
        accessible: item.room.accessible,
        primaryNodeId: item.room.primaryNodeId,
      })),
    };
  }

  @Patch(':buildingCode/:codeId')
  async updateMetadata(
    @Param('buildingCode') buildingCode: string,
    @Param('codeId') codeId: string,
    @Body() dto: UpdateRoomMetadataDto,
  ): Promise<unknown> {
    const existing = await this.roomsRepo.findByCodeOnly(buildingCode, codeId);
    if (!existing) {
      throw new NotFoundException(`Room "${codeId}" in building "${buildingCode}" not found`);
    }
    const updated = await this.roomsRepo.updateMetadata(
      existing.id,
      {
        label: dto.label,
        category: dto.category,
        keywords: dto.keywords,
        accessible: dto.accessible,
      },
      existing,
    );
    if (!updated) {
      throw new NotFoundException(`Room "${codeId}" in building "${buildingCode}" not found`);
    }
    return {
      id: updated.id,
      codeId: updated.codeId,
      buildingCode,
      floorNumber: updated.floorNumber,
      label: updated.label,
      category: updated.category,
      keywords: updated.keywords ?? [],
      accessible: updated.accessible,
    };
  }
}
