import type { BuildingRow } from '@core/database/schema/buildings';
import type { FloorRow } from '@core/database/schema/floors';
import type { MapAssetRow } from '@core/database/schema/map-assets';

export interface BuildingSummaryView {
  id: string;
  code: string;
  name: string;
  address: string | null;
  status: 'draft' | 'live';
  finalizedAt: string | null;
  createdAt: string;
  updatedAt: string;
  floorCount: number;
}

export function toBuildingSummary(building: BuildingRow, floorCount: number): BuildingSummaryView {
  return {
    id: building.id,
    code: building.code,
    name: building.name,
    address: building.address,
    status: building.status,
    finalizedAt: building.finalizedAt?.toISOString() ?? null,
    createdAt: building.createdAt.toISOString(),
    updatedAt: building.updatedAt.toISOString(),
    floorCount,
  };
}

export interface FloorSummaryView {
  id: string;
  number: number;
  name: string | null;
  activeAssetId: string | null;
  activeVersion: number | null;
  nodesCount: number | null;
  edgesCount: number | null;
  roomsCount: number | null;
}

export function toFloorSummary(floor: FloorRow, asset: MapAssetRow | null): FloorSummaryView {
  return {
    id: floor.id,
    number: floor.number,
    name: floor.name,
    activeAssetId: floor.activeAssetId,
    activeVersion: asset?.version ?? null,
    nodesCount: asset?.nodesCount ?? null,
    edgesCount: asset?.edgesCount ?? null,
    roomsCount: asset?.roomsCount ?? null,
  };
}

export interface FloorVersionView {
  id: string;
  version: number;
  sha256: string;
  bytes: number;
  mime: string;
  nodesCount: number;
  edgesCount: number;
  roomsCount: number;
  uploadedAt: string;
  isActive: boolean;
}

export function toFloorVersion(asset: MapAssetRow, activeAssetId: string | null): FloorVersionView {
  return {
    id: asset.id,
    version: asset.version,
    sha256: asset.sha256,
    bytes: asset.bytes,
    mime: asset.mime,
    nodesCount: asset.nodesCount,
    edgesCount: asset.edgesCount,
    roomsCount: asset.roomsCount,
    uploadedAt: asset.uploadedAt.toISOString(),
    isActive: asset.id === activeAssetId,
  };
}
