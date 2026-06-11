import { Controller, Get, HttpStatus, Param, ParseIntPipe, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { MAP_ROUTE_PREFIX } from '@modules/maps/constants/maps.constants';
import { toBuildingSummary, toFloorSummary } from '@modules/maps/mappers/maps.mapper';
import { MapsQueryService } from '@modules/maps/services/maps-query.service';

@Controller(MAP_ROUTE_PREFIX)
@AllowGuest()
export class MapsController {
  constructor(private readonly queryService: MapsQueryService) {}

  @Get('buildings')
  async listBuildings(): Promise<unknown[]> {
    const items = await this.queryService.listBuildingsWithFloorCounts({ liveOnly: true });
    return items.map((item) => toBuildingSummary(item.building, item.floorCount));
  }

  @Get('buildings/:code')
  async getBuilding(@Param('code') code: string): Promise<unknown> {
    const details = await this.queryService.getBuildingByCode(code, true);
    return {
      ...toBuildingSummary(details.building, details.floors.length),
      floors: details.floors.map((f) => toFloorSummary(f.floor, f.activeAsset)),
    };
  }

  @Get('buildings/:code/floors/:number')
  async getFloor(
    @Param('code') code: string,
    @Param('number', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }))
    number: number,
  ): Promise<unknown> {
    const { building, floor, activeAsset } = await this.queryService.getFloorByCode(
      code,
      number,
      true,
    );
    return {
      buildingCode: building.code,
      buildingName: building.name,
      floorNumber: floor.number,
      floorName: floor.name,
      activeAssetId: activeAsset.id,
      activeVersion: activeAsset.version,
      sha256: activeAsset.sha256,
      graph: activeAsset.graphJson,
    };
  }

  @Get('buildings/:code/floors/:number/svg')
  async getFloorSvg(
    @Param('code') code: string,
    @Param('number', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }))
    number: number,
    @Res({ passthrough: false }) reply: FastifyReply,
  ): Promise<void> {
    const { url } = await this.queryService.getFloorSvgPresignedUrl(code, number, true);
    reply.redirect(url, HttpStatus.FOUND);
  }
}
