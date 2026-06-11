import { Injectable, NotFoundException } from '@nestjs/common';
import type { BuildingRow } from '@core/database/schema/buildings';
import type { FloorRow } from '@core/database/schema/floors';
import type { MapAssetRow } from '@core/database/schema/map-assets';
import { StorageService } from '@core/storage/storage.service';
import { BuildingsRepository } from '@modules/maps/repositories/buildings.repository';
import { FloorsRepository } from '@modules/maps/repositories/floors.repository';
import { MapAssetsRepository } from '@modules/maps/repositories/map-assets.repository';

export interface BuildingDetails {
  readonly building: BuildingRow;
  readonly floors: ReadonlyArray<FloorWithActiveAsset>;
}

export interface FloorWithActiveAsset {
  readonly floor: FloorRow;
  readonly activeAsset: MapAssetRow | null;
}

@Injectable()
export class MapsQueryService {
  constructor(
    private readonly buildingsRepo: BuildingsRepository,
    private readonly floorsRepo: FloorsRepository,
    private readonly assetsRepo: MapAssetsRepository,
    private readonly storage: StorageService,
  ) {}

  async listLiveBuildings(): Promise<BuildingRow[]> {
    return this.buildingsRepo.listLive();
  }

  async listAllBuildings(): Promise<BuildingRow[]> {
    return this.buildingsRepo.listAll();
  }

  async listBuildingsWithFloorCounts(options: {
    liveOnly: boolean;
  }): Promise<Array<{ building: BuildingRow; floorCount: number }>> {
    const buildings = options.liveOnly
      ? await this.buildingsRepo.listLive()
      : await this.buildingsRepo.listAll();
    const result: Array<{ building: BuildingRow; floorCount: number }> = [];
    for (const building of buildings) {
      const floors = await this.floorsRepo.listByBuilding(building.id);
      result.push({ building, floorCount: floors.length });
    }
    return result;
  }

  async getBuildingByCode(code: string, requireLive: boolean): Promise<BuildingDetails> {
    const building = await this.buildingsRepo.findByCode(code);
    if (!building) {
      throw new NotFoundException(`Building "${code}" not found`);
    }
    if (requireLive && building.status !== 'live') {
      throw new NotFoundException(`Building "${code}" is not published`);
    }
    const floors = await this.floorsRepo.listByBuilding(building.id);
    const enriched: FloorWithActiveAsset[] = [];
    for (const floor of floors) {
      const activeAsset = floor.activeAssetId
        ? await this.assetsRepo.findById(floor.activeAssetId)
        : null;
      enriched.push({ floor, activeAsset });
    }
    enriched.sort((a, b) => a.floor.number - b.floor.number);
    return { building, floors: enriched };
  }

  async getFloorByCode(
    code: string,
    floorNumber: number,
    requireLive: boolean,
  ): Promise<{ building: BuildingRow; floor: FloorRow; activeAsset: MapAssetRow }> {
    const building = await this.buildingsRepo.findByCode(code);
    if (!building) {
      throw new NotFoundException(`Building "${code}" not found`);
    }
    if (requireLive && building.status !== 'live') {
      throw new NotFoundException(`Building "${code}" is not published`);
    }
    const floor = await this.floorsRepo.findByBuildingAndNumber(building.id, floorNumber);
    if (!floor || !floor.activeAssetId) {
      throw new NotFoundException(`Floor ${floorNumber} for building "${code}" not found`);
    }
    const activeAsset = await this.assetsRepo.findById(floor.activeAssetId);
    if (!activeAsset) {
      throw new NotFoundException(
        `Active map asset for floor ${floorNumber} of building "${code}" not found`,
      );
    }
    return { building, floor, activeAsset };
  }

  async listFloorVersions(
    code: string,
    floorNumber: number,
  ): Promise<{
    floor: FloorRow;
    versions: MapAssetRow[];
    activeAssetId: string | null;
  }> {
    const building = await this.buildingsRepo.findByCode(code);
    if (!building) {
      throw new NotFoundException(`Building "${code}" not found`);
    }
    const floor = await this.floorsRepo.findByBuildingAndNumber(building.id, floorNumber);
    if (!floor) {
      throw new NotFoundException(`Floor ${floorNumber} for building "${code}" not found`);
    }
    const versions = await this.assetsRepo.listByFloor(floor.id);
    return { floor, versions, activeAssetId: floor.activeAssetId };
  }

  async getFloorSvgPresignedUrl(
    code: string,
    floorNumber: number,
    requireLive: boolean,
  ): Promise<{ url: string; sha256: string; mime: string }> {
    const { activeAsset } = await this.getFloorByCode(code, floorNumber, requireLive);
    const url = await this.storage.presignGet(activeAsset.s3Key, {
      responseContentType: activeAsset.mime,
    });
    return { url, sha256: activeAsset.sha256, mime: activeAsset.mime };
  }
}
