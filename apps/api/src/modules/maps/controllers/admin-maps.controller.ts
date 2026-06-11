import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  PayloadTooLargeException,
  Post,
  Req,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';
import type { FastifyRequest } from 'fastify';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import { Roles } from '@core/auth/decorators/roles.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { ADMIN_MAP_ROUTE_PREFIX } from '@modules/maps/constants/maps.constants';
import { ActivateVersionDto } from '@modules/maps/dtos/activate-version.dto';
import { CreateBuildingDto } from '@modules/maps/dtos/create-building.dto';
import {
  toBuildingSummary,
  toFloorSummary,
  toFloorVersion,
} from '@modules/maps/mappers/maps.mapper';
import { UpdateBuildingDto } from '@modules/maps/dtos/update-building.dto';
import { MapsAdminService } from '@modules/maps/services/maps-admin.service';
import { MapsQueryService } from '@modules/maps/services/maps-query.service';

@Controller(ADMIN_MAP_ROUTE_PREFIX)
@Roles('admin')
export class AdminMapsController {
  constructor(
    private readonly adminService: MapsAdminService,
    private readonly queryService: MapsQueryService,
  ) {}

  @Throttle({ default: { ttl: seconds(60), limit: 30 } })
  @Post('floors')
  @HttpCode(HttpStatus.CREATED)
  async uploadFloor(
    @Req() request: FastifyRequest,
    @CurrentUser() authContext: AuthContext | undefined,
  ): Promise<unknown> {
    if (!request.isMultipart()) {
      throw new UnsupportedMediaTypeException('Expected multipart/form-data with a single file');
    }

    let file;
    try {
      file = await request.file();
    } catch (error) {
      const code = (error as { code?: string } | undefined)?.code;
      if (code === 'FST_REQ_FILE_TOO_LARGE') {
        throw new PayloadTooLargeException('Uploaded file exceeds size limit');
      }
      throw error;
    }
    if (!file) {
      throw new BadRequestException('Multipart request must contain a file part');
    }

    let buffer: Buffer;
    try {
      buffer = await file.toBuffer();
    } catch (error) {
      const code = (error as { code?: string } | undefined)?.code;
      if (code === 'FST_REQ_FILE_TOO_LARGE') {
        throw new PayloadTooLargeException('Uploaded file exceeds size limit');
      }
      throw error;
    }

    const result = await this.adminService.uploadFloor({
      buffer,
      fileName: file.filename,
      mime: file.mimetype,
      uploaderId:
        authContext && authContext.kind === 'authenticated' ? authContext.userId : undefined,
    });

    return {
      status: result.status,
      buildingCode: result.building.code,
      buildingId: result.building.id,
      buildingStatus: result.building.status,
      floorNumber: result.floor.number,
      floorId: result.floor.id,
      assetId: result.asset.id,
      version: result.asset.version,
      sha256: result.asset.sha256,
    };
  }

  @Delete('buildings/:code/floors/:number')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteFloor(
    @Param('code') code: string,
    @Param('number', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }))
    number: number,
  ): Promise<void> {
    await this.adminService.deleteFloor(code, number);
  }

  @Post('buildings/:code/finalize')
  @HttpCode(HttpStatus.OK)
  async finalize(@Param('code') code: string): Promise<unknown> {
    const result = await this.adminService.finalize(code);
    if (result.status === 'live' && result.building) {
      return {
        status: 'live',
        buildingId: result.building.id,
        buildingCode: result.building.code,
        finalizedAt: result.building.finalizedAt?.toISOString() ?? new Date().toISOString(),
      };
    }
    return {
      status: 'rejected',
      reason: result.reason,
      components: result.components ?? [],
    };
  }

  @Patch('buildings/:code')
  async patchBuilding(
    @Param('code') code: string,
    @Body() dto: UpdateBuildingDto,
  ): Promise<unknown> {
    const updated = await this.adminService.patchBuilding(code, {
      name: dto.name,
      address: dto.address,
    });
    const details = await this.queryService.getBuildingByCode(updated.code, false);
    return toBuildingSummary(updated, details.floors.length);
  }

  @Get('buildings')
  async listBuildings(): Promise<unknown[]> {
    const items = await this.queryService.listBuildingsWithFloorCounts({ liveOnly: false });
    return items.map((item) => toBuildingSummary(item.building, item.floorCount));
  }

  @Post('buildings')
  @HttpCode(HttpStatus.CREATED)
  async createBuilding(@Body() dto: CreateBuildingDto): Promise<unknown> {
    const created = await this.adminService.createBuilding({
      code: dto.code,
      name: dto.name,
      address: dto.address ?? null,
    });
    return toBuildingSummary(created, 0);
  }

  @Delete('buildings/:code')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteBuilding(@Param('code') code: string): Promise<void> {
    await this.adminService.deleteBuilding(code);
  }

  @Get('buildings/:code')
  async getBuilding(@Param('code') code: string): Promise<unknown> {
    const details = await this.queryService.getBuildingByCode(code, false);
    return {
      ...toBuildingSummary(details.building, details.floors.length),
      floors: details.floors.map((f) => toFloorSummary(f.floor, f.activeAsset)),
    };
  }

  @Get('buildings/:code/floors/:number/versions')
  async listVersions(
    @Param('code') code: string,
    @Param('number', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }))
    number: number,
  ): Promise<unknown> {
    const result = await this.queryService.listFloorVersions(code, number);
    return {
      floorId: result.floor.id,
      floorNumber: result.floor.number,
      activeAssetId: result.activeAssetId,
      versions: result.versions.map((v) => toFloorVersion(v, result.activeAssetId)),
    };
  }

  @Post('buildings/:code/floors/:number/activate-version')
  @HttpCode(HttpStatus.OK)
  async activateVersion(
    @Param('code') code: string,
    @Param('number', new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }))
    number: number,
    @Body() dto: ActivateVersionDto,
  ): Promise<unknown> {
    const result = await this.adminService.activateVersion(code, number, dto.assetId);
    return {
      floorId: result.floor.id,
      floorNumber: result.floor.number,
      activeAssetId: result.floor.activeAssetId,
      version: result.asset.version,
    };
  }
}
