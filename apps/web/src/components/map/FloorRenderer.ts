import type { ComponentType } from 'react';

import type { FloorGraph } from '@/types/api.types';

/**
 * Open-Closed contract for floor renderers.
 *
 * The map canvas does not care HOW a floor is drawn — only that the
 * renderer accepts a building code + floor number + optional graph and
 * produces a React element scaled to its container. Future renderers
 * (canvas/WebGL, raster image, alternative vector formats) implement
 * this signature without changes to MapCanvas.
 */
export type FloorRendererProps = {
  buildingCode: string;
  floorNumber: number;
  graph?: FloorGraph['graph'];
  className?: string;
};

export type FloorRenderer = ComponentType<FloorRendererProps>;
