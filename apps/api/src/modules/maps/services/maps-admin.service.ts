import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DATABASE_CONNECTION } from '@core/database/database.tokens';
import type { DatabaseClient } from '@core/database/database.types';
import type { BuildingRow } from '@core/database/schema/buildings';
import type { FloorRow } from '@core/database/schema/floors';
import type { MapAssetRow } from '@core/database/schema/map-assets';
import { StorageService } from '@core/storage/storage.service';
import { type FloorGraph, floorGraphSchema } from '@modules/maps/types/graph.types';
import type { ParsedFloor } from '@modules/maps/types/parsed-floor.types';
import type {
  BuildingValidationResult,
  DisconnectedComponent,
} from '@modules/maps/types/validation.types';
import { SVG_MIME } from '@modules/maps/constants/maps.constants';
import { ParserRegistryService } from '@modules/maps/parsers/parser-registry.service';
import { BuildingsRepository } from '@modules/maps/repositories/buildings.repository';
import { FloorsRepository } from '@modules/maps/repositories/floors.repository';
import { MapAssetsRepository } from '@modules/maps/repositories/map-assets.repository';
import {
  BuildingValidationService,
  type FloorWithGraph,
} from '@modules/maps/services/building-validation.service';
import { FloorValidationService } from '@modules/maps/services/floor-validation.service';
import { RoomsSyncService } from '@modules/rooms/services/rooms-sync.service';

export interface UploadFloorInput {
  readonly buffer: Buffer;
  readonly fileName: string;
  readonly mime: string | undefined;
  readonly uploaderId?: string | null;
}

export type UploadStatus = 'created' | 'updated' | 'unchanged';

export interface UploadFloorResult {
  readonly status: UploadStatus;
  readonly building: BuildingRow;
  readonly floor: FloorRow;
  readonly asset: MapAssetRow;
}

export interface FinalizeResult {
  readonly status: 'live' | 'rejected';
  readonly building?: BuildingRow;
  readonly reason?: 'EMPTY' | 'DISCONNECTED';
  readonly components?: readonly DisconnectedComponent[];
}

@Injectable()
export class MapsAdminService {
  private readonly logger = new Logger(MapsAdminService.name);

  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: DatabaseClient,
    private readonly parserRegistry: ParserRegistryService,
    private readonly floorValidation: FloorValidationService,
    private readonly buildingValidation: BuildingValidationService,
    private readonly buildingsRepo: BuildingsRepository,
    private readonly floorsRepo: FloorsRepository,
    private readonly assetsRepo: MapAssetsRepository,
    private readonly storage: StorageService,
    private readonly roomsSync: RoomsSyncService,
  ) {}

  async uploadFloor(input: UploadFloorInput): Promise<UploadFloorResult> {
    const parser = this.parserRegistry.resolve({ mime: input.mime, fileName: input.fileName });
    const parsed = await parser.parse(input.buffer, {
      mime: (input.mime ?? SVG_MIME).toLowerCase(),
      fileName: input.fileName,
    });
    this.floorValidation.validate(parsed);

    const s3Key = this.buildS3Key(parsed);
    await this.storage.putObject({
      key: s3Key,
      body: input.buffer,
      contentType: parsed.sourceMeta.mime,
      metadata: {
        'building-code': parsed.building.code,
        'floor-number': String(parsed.floor.number),
        sha256: parsed.sourceMeta.sha256,
      },
    });

    return this.db.transaction(async (txRaw) => {
      const tx = txRaw as unknown as DatabaseClient;

      const buildingResult = await this.upsertBuilding(parsed, tx);
      const floorResult = await this.upsertFloor(buildingResult.building, parsed, tx);

      const existingAsset = await this.assetsRepo.findByFloorAndSha(
        floorResult.floor.id,
        parsed.sourceMeta.sha256,
        tx,
      );

      if (existingAsset) {
        const wasActive = floorResult.floor.activeAssetId === existingAsset.id;
        if (!wasActive) {
          await this.floorsRepo.setActiveAsset(floorResult.floor.id, existingAsset.id, tx);
        }
        // Use freshly parsed graph (newest parser semantics) for rooms-sync,
        // not existingAsset.graphJson which may have older field shapes.
        await this.roomsSync.syncFloor({
          buildingId: buildingResult.building.id,
          floorId: floorResult.floor.id,
          floorNumber: floorResult.floor.number,
          graph: parsed.graph,
          tx,
        });
        if (!wasActive && buildingResult.building.status === 'live') {
          await this.revalidateLiveOrThrow(buildingResult.building.id, tx);
        }
        return {
          status: 'unchanged',
          building: buildingResult.building,
          floor: floorResult.floor,
          asset: existingAsset,
        };
      }

      const version = await this.assetsRepo.getNextVersion(floorResult.floor.id, tx);
      const newAsset = await this.assetsRepo.insert(
        {
          floorId: floorResult.floor.id,
          version,
          sha256: parsed.sourceMeta.sha256,
          s3Key,
          mime: parsed.sourceMeta.mime,
          bytes: parsed.sourceMeta.bytes,
          nodesCount: parsed.graph.nodes.length,
          edgesCount: parsed.graph.edges.length,
          roomsCount: parsed.graph.rooms.length,
          graphJson: parsed.graph,
          uploadedById: input.uploaderId ?? null,
        },
        tx,
      );
      const updatedFloor = await this.floorsRepo.setActiveAsset(
        floorResult.floor.id,
        newAsset.id,
        tx,
      );
      const finalFloor = updatedFloor ?? floorResult.floor;

      await this.roomsSync.syncFloor({
        buildingId: buildingResult.building.id,
        floorId: finalFloor.id,
        floorNumber: finalFloor.number,
        graph: parsed.graph,
        tx,
      });

      if (buildingResult.building.status === 'live') {
        await this.revalidateLiveOrThrow(buildingResult.building.id, tx);
      }

      return {
        status: buildingResult.created || floorResult.created ? 'created' : 'updated',
        building: buildingResult.building,
        floor: finalFloor,
        asset: newAsset,
      };
    });
  }

  async deleteFloor(buildingCode: string, floorNumber: number): Promise<void> {
    await this.db.transaction(async (txRaw) => {
      const tx = txRaw as unknown as DatabaseClient;
      const building = await this.buildingsRepo.findByCode(buildingCode, tx);
      if (!building) {
        throw new NotFoundException(`Building "${buildingCode}" not found`);
      }
      const floor = await this.floorsRepo.findByBuildingAndNumber(building.id, floorNumber, tx);
      if (!floor) {
        throw new NotFoundException(
          `Floor ${floorNumber} for building "${buildingCode}" not found`,
        );
      }
      await this.floorsRepo.deleteById(floor.id, tx);
      if (building.status === 'live') {
        await this.revalidateLiveOrThrow(building.id, tx);
      }
    });
  }

  async finalize(buildingCode: string): Promise<FinalizeResult> {
    return this.db.transaction(async (txRaw) => {
      const tx = txRaw as unknown as DatabaseClient;
      const building = await this.buildingsRepo.findByCode(buildingCode, tx);
      if (!building) {
        throw new NotFoundException(`Building "${buildingCode}" not found`);
      }
      if (building.status === 'live') {
        return { status: 'live', building };
      }

      const floors = await this.loadFloorsWithGraphs(building.id, tx);
      const result = this.buildingValidation.validate(floors);
      if (!result.ok) {
        return { status: 'rejected', reason: result.reason, components: result.components };
      }

      const finalized = await this.buildingsRepo.finalize(building.id, tx);
      if (!finalized) {
        throw new Error('Failed to finalize building');
      }
      return { status: 'live', building: finalized };
    });
  }

  /** Manually create an (empty, draft) building collection. */
  async createBuilding(input: {
    code: string;
    name: string;
    address?: string | null;
  }): Promise<BuildingRow> {
    const existing = await this.buildingsRepo.findByCode(input.code);
    if (existing) {
      throw new ConflictException(`Building with code "${input.code}" already exists`);
    }
    return this.buildingsRepo.insert({
      code: input.code,
      name: input.name,
      address: input.address ?? null,
      status: 'draft',
    });
  }

  /**
   * Delete a building with all of its floors, map versions and rooms
   * (DB cascades). Stored SVG objects remain in S3 as immutable history.
   */
  async deleteBuilding(buildingCode: string): Promise<void> {
    const building = await this.buildingsRepo.findByCode(buildingCode);
    if (!building) {
      throw new NotFoundException(`Building "${buildingCode}" not found`);
    }
    await this.buildingsRepo.deleteById(building.id);
  }

  async patchBuilding(
    buildingCode: string,
    patch: { name?: string; address?: string | null },
  ): Promise<BuildingRow> {
    const building = await this.buildingsRepo.findByCode(buildingCode);
    if (!building) {
      throw new NotFoundException(`Building "${buildingCode}" not found`);
    }
    const updated = await this.buildingsRepo.updateMeta(building.id, patch);
    if (!updated) {
      throw new Error('Failed to update building');
    }
    return updated;
  }

  async activateVersion(
    buildingCode: string,
    floorNumber: number,
    assetId: string,
  ): Promise<{ floor: FloorRow; asset: MapAssetRow }> {
    return this.db.transaction(async (txRaw) => {
      const tx = txRaw as unknown as DatabaseClient;
      const building = await this.buildingsRepo.findByCode(buildingCode, tx);
      if (!building) {
        throw new NotFoundException(`Building "${buildingCode}" not found`);
      }
      const floor = await this.floorsRepo.findByBuildingAndNumber(building.id, floorNumber, tx);
      if (!floor) {
        throw new NotFoundException(
          `Floor ${floorNumber} for building "${buildingCode}" not found`,
        );
      }
      const asset = await this.assetsRepo.findById(assetId, tx);
      if (!asset || asset.floorId !== floor.id) {
        throw new BadRequestException(
          `Asset ${assetId} does not belong to floor ${floorNumber} of building "${buildingCode}"`,
        );
      }
      const updated = await this.floorsRepo.setActiveAsset(floor.id, asset.id, tx);
      if (!updated) {
        throw new Error('Failed to activate version');
      }
      await this.roomsSync.syncFloor({
        buildingId: building.id,
        floorId: updated.id,
        floorNumber: updated.number,
        graph: this.parseGraph(asset.graphJson),
        tx,
      });
      if (building.status === 'live') {
        await this.revalidateLiveOrThrow(building.id, tx);
      }
      return { floor: updated, asset };
    });
  }

  private async upsertBuilding(
    parsed: ParsedFloor,
    tx: DatabaseClient,
  ): Promise<{ building: BuildingRow; created: boolean }> {
    const existing = await this.buildingsRepo.findByCode(parsed.building.code, tx);
    if (existing) {
      const namePatch =
        parsed.building.name && existing.name !== parsed.building.name
          ? { name: parsed.building.name }
          : null;
      const addressPatch =
        parsed.building.address && existing.address !== parsed.building.address
          ? { address: parsed.building.address }
          : null;
      if (namePatch || addressPatch) {
        const updated = await this.buildingsRepo.updateMeta(
          existing.id,
          { ...(namePatch ?? {}), ...(addressPatch ?? {}) },
          tx,
        );
        return { building: updated ?? existing, created: false };
      }
      return { building: existing, created: false };
    }
    const inserted = await this.buildingsRepo.insert(
      {
        code: parsed.building.code,
        name: parsed.building.name ?? `Building ${parsed.building.code}`,
        address: parsed.building.address ?? null,
        status: 'draft',
      },
      tx,
    );
    return { building: inserted, created: true };
  }

  private async upsertFloor(
    building: BuildingRow,
    parsed: ParsedFloor,
    tx: DatabaseClient,
  ): Promise<{ floor: FloorRow; created: boolean }> {
    const existing = await this.floorsRepo.findByBuildingAndNumber(
      building.id,
      parsed.floor.number,
      tx,
    );
    if (existing) {
      return { floor: existing, created: false };
    }
    const inserted = await this.floorsRepo.insert(
      {
        buildingId: building.id,
        number: parsed.floor.number,
        name: parsed.floor.name ?? null,
        activeAssetId: null,
      },
      tx,
    );
    return { floor: inserted, created: true };
  }

  private buildS3Key(parsed: ParsedFloor): string {
    const number = String(parsed.floor.number).padStart(2, '0');
    return `buildings/${parsed.building.code}/floors/${number}/${parsed.sourceMeta.sha256}.svg`;
  }

  private async loadFloorsWithGraphs(
    buildingId: string,
    tx: DatabaseClient,
  ): Promise<FloorWithGraph[]> {
    const floors = await this.floorsRepo.listByBuilding(buildingId, tx);
    const result: FloorWithGraph[] = [];
    for (const floor of floors) {
      if (!floor.activeAssetId) {
        continue;
      }
      const asset = await this.assetsRepo.findById(floor.activeAssetId, tx);
      if (!asset) {
        continue;
      }
      const graph = this.parseGraph(asset.graphJson);
      result.push({ number: floor.number, graph });
    }
    return result;
  }

  private parseGraph(value: unknown): FloorGraph {
    const parsed = floorGraphSchema.safeParse(value);
    if (!parsed.success) {
      throw new ConflictException('Stored floor graph is malformed');
    }
    return parsed.data;
  }

  private async revalidateLiveOrThrow(buildingId: string, tx: DatabaseClient): Promise<void> {
    const floors = await this.loadFloorsWithGraphs(buildingId, tx);
    const result: BuildingValidationResult = this.buildingValidation.validate(floors);
    if (!result.ok) {
      throw new UnprocessableEntityException({
        message: 'Building graph is no longer connected after this change',
        reason: result.reason,
        components: result.components,
      });
    }
  }
}
