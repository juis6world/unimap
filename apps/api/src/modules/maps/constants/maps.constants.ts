export const SVG_MIME = 'image/svg+xml';

export const SUPPORTED_INPUT_MIMES: readonly string[] = [SVG_MIME];

export const ID_TYPE = {
  Building: '10',
  Floor: '20',
  Node: '31',
  Edge: '32',
  Room: '33',
  Walls: '34',
} as const;

export const INTER_FLOOR_TOKEN = '00';

export const NUMERIC_2 = String.raw`\d{2}`;
export const NUMERIC_3 = String.raw`\d{3}`;

export const ID_REGEX = {
  Building: new RegExp(`^${ID_TYPE.Building}-(${NUMERIC_2})$`),
  Floor: new RegExp(`^${ID_TYPE.Floor}-(${NUMERIC_2})-(${NUMERIC_2})$`),
  Node: new RegExp(`^${ID_TYPE.Node}-(${NUMERIC_2})-(${NUMERIC_2})-(${NUMERIC_3})$`),
  Edge: new RegExp(`^${ID_TYPE.Edge}-(${NUMERIC_2})-(${NUMERIC_2})-(${NUMERIC_3})$`),
  Room: new RegExp(`^${ID_TYPE.Room}-(${NUMERIC_2})-(${NUMERIC_2})-(${NUMERIC_3})$`),
};

export const NODE_TYPES = ['regular', 'sup', 'door', 'stair', 'elevator', 'entrance'] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export const MAP_ROUTE_PREFIX = 'maps';
export const ADMIN_MAP_ROUTE_PREFIX = 'admin/maps';
