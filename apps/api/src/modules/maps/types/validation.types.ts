export type FloorValidationFailureReason =
  | 'INVALID_BUILDING_ID'
  | 'INVALID_FLOOR_ID'
  | 'INVALID_NODE_ID'
  | 'INVALID_EDGE_ID'
  | 'INVALID_ROOM_ID'
  | 'BUILDING_CODE_MISMATCH'
  | 'FLOOR_NUMBER_MISMATCH'
  | 'EDGE_REFERENCES_UNKNOWN_NODE'
  | 'INTRA_FLOOR_DISCONNECTED'
  | 'EMPTY_GRAPH';

export interface FloorValidationIssue {
  readonly reason: FloorValidationFailureReason;
  readonly message: string;
  readonly path?: string;
  readonly samples?: readonly string[];
}

export interface DisconnectedComponent {
  readonly floors: readonly number[];
  readonly nodeCount: number;
  readonly nodeSamples: readonly string[];
}

export type BuildingValidationResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: 'EMPTY' | 'DISCONNECTED';
      readonly components: readonly DisconnectedComponent[];
    };
