import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EnvService } from '@core/config/env.service';
import { ID_REGEX } from '@modules/maps/constants/maps.constants';
import { BuildingsRepository } from '@modules/maps/repositories/buildings.repository';
import { FloorsRepository } from '@modules/maps/repositories/floors.repository';
import { MapAssetsRepository } from '@modules/maps/repositories/map-assets.repository';
import { type FloorGraph, floorGraphSchema } from '@modules/maps/types/graph.types';
import type {
  BuildingCombinedGraph,
  PathEdge,
  PathNodeMeta,
} from '@modules/wayfinding/types/path-graph.types';

interface CachedGraph {
  readonly graph: BuildingCombinedGraph;
}

@Injectable()
export class BuildingGraphLoaderService {
  private readonly logger = new Logger(BuildingGraphLoaderService.name);
  private readonly cache = new Map<string, CachedGraph>();
  private readonly maxEntries: number;

  constructor(
    private readonly buildingsRepo: BuildingsRepository,
    private readonly floorsRepo: FloorsRepository,
    private readonly assetsRepo: MapAssetsRepository,
    private readonly envService: EnvService,
  ) {
    this.maxEntries = envService.get('SHORTEST_PATH_CACHE_SIZE');
  }

  async load(buildingCode: string, options: { liveOnly: boolean }): Promise<BuildingCombinedGraph> {
    const building = await this.buildingsRepo.findByCode(buildingCode);
    if (!building) {
      throw new NotFoundException(`Building "${buildingCode}" not found`);
    }
    if (options.liveOnly && building.status !== 'live') {
      throw new NotFoundException(`Building "${buildingCode}" is not published`);
    }
    const floors = await this.floorsRepo.listByBuilding(building.id);
    if (floors.length === 0) {
      throw new NotFoundException(`Building "${buildingCode}" has no floors`);
    }

    const activeAssetIds = floors
      .map((f) => f.activeAssetId)
      .filter((id): id is string => Boolean(id))
      .sort();
    const cacheKey = `${building.id}:${activeAssetIds.join(',')}`;

    const cached = this.cache.get(cacheKey);
    if (cached) {
      this.touch(cacheKey, cached);
      return cached.graph;
    }

    const floorGraphs: Array<{ number: number; graph: FloorGraph }> = [];
    for (const floor of floors) {
      if (!floor.activeAssetId) {
        continue;
      }
      const asset = await this.assetsRepo.findById(floor.activeAssetId);
      if (!asset) {
        continue;
      }
      const parsed = floorGraphSchema.safeParse(asset.graphJson);
      if (!parsed.success) {
        this.logger.warn(`Floor ${floor.number} graphJson is malformed; skipping`);
        continue;
      }
      floorGraphs.push({ number: floor.number, graph: parsed.data });
    }

    const graph = this.buildCombined(cacheKey, floorGraphs);
    this.cache.set(cacheKey, { graph });
    this.evictIfNeeded();
    return graph;
  }

  invalidate(buildingId: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${buildingId}:`)) {
        this.cache.delete(key);
      }
    }
  }

  invalidateAll(): void {
    this.cache.clear();
  }

  private buildCombined(
    cacheKey: string,
    floorGraphs: ReadonlyArray<{ number: number; graph: FloorGraph }>,
  ): BuildingCombinedGraph {
    const nodes = new Map<string, PathNodeMeta>();
    const adjacency = new Map<string, PathEdge[]>();
    const floorNumbers = new Set<number>();

    const ensureAdj = (nodeId: string): PathEdge[] => {
      let arr = adjacency.get(nodeId);
      if (!arr) {
        arr = [];
        adjacency.set(nodeId, arr);
      }
      return arr;
    };

    for (const { number, graph } of floorGraphs) {
      floorNumbers.add(number);
      for (const node of graph.nodes) {
        const existing = nodes.get(node.id);
        const floor = this.resolveNodeFloor(node.id, number);
        if (!existing) {
          nodes.set(node.id, {
            id: node.id,
            floor,
            x: node.x ?? null,
            y: node.y ?? null,
          });
          adjacency.set(node.id, []);
        } else if (
          (existing.x === null || existing.y === null) &&
          node.x !== undefined &&
          node.y !== undefined
        ) {
          nodes.set(node.id, { ...existing, x: node.x, y: node.y });
        }
      }
      for (const edge of graph.edges) {
        if (!nodes.has(edge.from) || !nodes.has(edge.to)) {
          continue;
        }
        ensureAdj(edge.from).push({ to: edge.to, weight: edge.weight });
        ensureAdj(edge.to).push({ to: edge.from, weight: edge.weight });
      }
    }

    return {
      cacheKey,
      nodes,
      adjacency,
      floorNumbers: Array.from(floorNumbers).sort((a, b) => a - b),
    };
  }

  private resolveNodeFloor(nodeId: string, fallbackFloor: number): number {
    const match = ID_REGEX.Node.exec(nodeId);
    if (!match) {
      return fallbackFloor;
    }
    const token = match[2];
    if (token === '00') {
      return fallbackFloor;
    }
    const parsed = Number.parseInt(token, 10);
    return Number.isFinite(parsed) ? parsed : fallbackFloor;
  }

  private touch(key: string, value: CachedGraph): void {
    this.cache.delete(key);
    this.cache.set(key, value);
  }

  private evictIfNeeded(): void {
    while (this.cache.size > this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) {
        return;
      }
      this.cache.delete(oldest);
    }
  }
}
