export interface PathNodeMeta {
  readonly id: string;
  readonly floor: number;
  readonly x: number | null;
  readonly y: number | null;
}

export interface PathEdge {
  readonly to: string;
  readonly weight: number;
}

export interface BuildingCombinedGraph {
  readonly cacheKey: string;
  readonly nodes: ReadonlyMap<string, PathNodeMeta>;
  readonly adjacency: ReadonlyMap<string, readonly PathEdge[]>;
  readonly floorNumbers: readonly number[];
}
