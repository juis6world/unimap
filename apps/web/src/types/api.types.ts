/**
 * TypeScript shapes mirroring backend DTOs that the frontend consumes.
 * Kept manually in sync with apps/api modules (see API reference in plan).
 */

export type UserRole = 'guest' | 'user' | 'admin';

export type MeResponse =
  | {
      kind: 'guest';
      userId: null;
      role: 'guest';
      email: null;
      isAnonymous: true;
      emailVerifiedAt: null;
    }
  | {
      kind: 'authenticated';
      userId: string;
      role: UserRole;
      email: string | null;
      isAnonymous: boolean;
      emailVerifiedAt: string | null;
    };

export type LoginResponse = {
  status: 'ok';
  role: UserRole;
  userId: string;
};

export type RegisterResponse = {
  status: 'verification_email_sent';
  userId: string;
};

export type GuestResponse = {
  status: 'ok';
  role: 'guest';
  userId: string;
};

// Maps
/**
 * Floor row as returned inside `GET /api/maps/buildings/:code.floors[]`.
 * Note that the backend's building-detail mapper exposes plain `number`/`name`,
 * whereas the single-floor endpoint (`GraphResponse`) uses `floorNumber`/`floorName`.
 * Keep both shapes in sync with the corresponding controllers, not with each other.
 */
export type FloorSummary = {
  id: string;
  number: number;
  name: string | null;
  activeAssetId: string | null;
  activeVersion: number | null;
  nodesCount: number | null;
  edgesCount: number | null;
  roomsCount: number | null;
};

export type BuildingSummary = {
  id: string;
  code: string;
  name: string;
  address: string | null;
  status: 'draft' | 'live';
  floors?: FloorSummary[];
};

export type GraphNode = {
  id: string;
  type: string;
  roomId: string | null;
  label?: string;
  x?: number;
  y?: number;
};

export type GraphEdge = {
  from: string;
  to: string;
  weight?: number;
};

export type GraphRoom = {
  id: string;
  label?: string;
  category?: string;
  keywords?: string[];
  accessible?: boolean;
  primaryNodeId?: string;
};

export type FloorGraph = {
  buildingCode: string;
  buildingName: string;
  floorNumber: number;
  floorName: string;
  activeAssetId: string | null;
  activeVersion: number | null;
  sha256: string | null;
  graph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
    rooms: GraphRoom[];
    viewBox?: { x: number; y: number; width: number; height: number } | null;
  } | null;
};

// Rooms
export type RoomCategoriesResponse = {
  categories: string[];
};

/** A single room as returned by GET /api/rooms/search. */
export type RoomSearchItem = {
  id: string;
  /** SVG room group id (e.g. "33-01-01-001"); used for highlight/select/path. */
  codeId: string;
  buildingCode: string;
  buildingName: string;
  floorNumber: number;
  label: string | null;
  category: string | null;
  keywords: string[];
  accessible: boolean | null;
  /** SVG node id (e.g. "31-01-01-001"). */
  primaryNodeId: string | null;
};

export type RoomSearchResponse = {
  items: RoomSearchItem[];
  limit: number;
  offset: number;
};

/** GET /api/rooms/:buildingCode/:codeId. */
export type RoomDetails = RoomSearchItem;

// Wayfinding (POST /api/maps/buildings/:code/path)
export type PathStep = {
  nodeId: string;
  floor: number;
  weightFromPrev: number;
};

export type FindPathResult = {
  buildingCode: string;
  fromRoomCode: string;
  toRoomCode: string;
  fromNodeId: string;
  toNodeId: string;
  totalDistance: number;
  hops: number;
  floorsTraversed: number[];
  steps: PathStep[];
};

// History
export type HistoryRoomSearchItem = {
  id: string;
  query: string | null;
  buildingCode: string | null;
  categories: string[] | null;
  resultCount: number | null;
  createdAt: string;
};

export type HistoryPathItem = {
  id: string;
  buildingCode: string;
  fromRoomCode: string;
  toRoomCode: string;
  /** Human-readable labels resolved by the backend at read time. */
  fromLabel: string | null;
  toLabel: string | null;
  totalDistance: number | null;
  floorsTraversed: number[];
  createdAt: string;
};

export type HistoryListResponse<T> = {
  items: T[];
};

// Saved (bookmarks)
export type SavedRoom = {
  id: string;
  buildingCode: string;
  codeId: string;
  floorNumber: number | null;
  label: string | null;
  category: string | null;
  createdAt: string;
};

export type SavedRoute = {
  id: string;
  buildingCode: string;
  fromRoomCode: string;
  toRoomCode: string;
  fromLabel: string | null;
  toLabel: string | null;
  totalDistance: number | null;
  floorsTraversed: number[];
  createdAt: string;
};

// Events
export type EventScope = 'global' | 'personal';

export type EventItem = {
  id: string;
  title: string;
  description: string | null;
  scope: EventScope;
  isPublished: boolean;
  isOwner: boolean;
  buildingCode: string;
  roomCodeId: string;
  floorNumber: number | null;
  roomLabel: string | null;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
};

export type CreateEventInput = {
  title: string;
  description?: string | null;
  buildingCode: string;
  roomCodeId: string;
  floorNumber?: number | null;
  roomLabel?: string | null;
  startsAt: string;
  endsAt?: string | null;
};

// Admin
export type AdminUser = {
  id: string;
  email: string | null;
  role: UserRole;
  isAnonymous: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
};

export type AdminRoom = {
  id: string;
  codeId: string;
  buildingCode: string;
  floorNumber: number;
  label: string | null;
  category: string | null;
  keywords: string[];
  accessible: boolean | null;
  primaryNodeId: string | null;
};
