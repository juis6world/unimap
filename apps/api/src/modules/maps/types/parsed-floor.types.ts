import type { FloorGraph } from '@modules/maps/types/graph.types';

export interface ParsedBuilding {
  readonly code: string;
  readonly name?: string;
  readonly address?: string;
}

export interface ParsedFloorMeta {
  readonly number: number;
  readonly name?: string;
}

export interface SourceMeta {
  readonly format: 'svg' | 'json';
  readonly mime: string;
  readonly sha256: string;
  readonly bytes: number;
}

export interface ParsedFloor {
  readonly building: ParsedBuilding;
  readonly floor: ParsedFloorMeta;
  readonly graph: FloorGraph;
  readonly sourceMeta: SourceMeta;
}
