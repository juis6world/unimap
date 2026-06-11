export type UserRole = 'guest' | 'user' | 'admin';

export type Me =
  | { kind: 'guest'; userId: null; role: 'guest' }
  | { kind: 'authenticated'; userId: string; role: UserRole; email: string | null };

export type AdminUser = {
  id: string;
  email: string | null;
  role: UserRole;
  isAnonymous: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
};

export type FloorSummary = {
  id: string;
  number: number;
  name: string | null;
  activeAssetId: string | null;
  activeVersion: number | null;
  roomsCount: number | null;
};

export type Building = {
  id: string;
  code: string;
  name: string;
  address: string | null;
  status: 'draft' | 'live';
  floors?: FloorSummary[];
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

export type EventScope = 'global' | 'personal';

export type EventItem = {
  id: string;
  title: string;
  description: string | null;
  scope: EventScope;
  isPublished: boolean;
  buildingCode: string;
  roomCodeId: string;
  floorNumber: number | null;
  roomLabel: string | null;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
};
