import { Injectable } from '@nestjs/common';
import { ID_REGEX } from '@modules/maps/constants/maps.constants';
import type { FloorGraph } from '@modules/maps/types/graph.types';
import type {
  BuildingValidationResult,
  DisconnectedComponent,
} from '@modules/maps/types/validation.types';

export interface FloorWithGraph {
  readonly number: number;
  readonly graph: FloorGraph;
}

@Injectable()
export class BuildingValidationService {
  validate(floors: readonly FloorWithGraph[]): BuildingValidationResult {
    if (floors.length === 0) {
      return { ok: false, reason: 'EMPTY', components: [] };
    }

    const nodeIds = new Set<string>();
    const adjacency = new Map<string, Set<string>>();

    for (const floor of floors) {
      for (const node of floor.graph.nodes) {
        nodeIds.add(node.id);
        if (!adjacency.has(node.id)) {
          adjacency.set(node.id, new Set());
        }
      }
      for (const edge of floor.graph.edges) {
        const fromSet = adjacency.get(edge.from);
        const toSet = adjacency.get(edge.to);
        if (fromSet) fromSet.add(edge.to);
        if (toSet) toSet.add(edge.from);
      }
    }

    if (nodeIds.size === 0) {
      return { ok: false, reason: 'EMPTY', components: [] };
    }

    const visited = new Set<string>();
    const components: string[][] = [];
    for (const start of nodeIds) {
      if (visited.has(start)) {
        continue;
      }
      const componentNodes: string[] = [];
      const queue: string[] = [start];
      visited.add(start);
      while (queue.length > 0) {
        const current = queue.shift() as string;
        componentNodes.push(current);
        const neighbors = adjacency.get(current) ?? new Set<string>();
        for (const next of neighbors) {
          if (!visited.has(next)) {
            visited.add(next);
            queue.push(next);
          }
        }
      }
      components.push(componentNodes);
    }

    if (components.length === 1) {
      return { ok: true };
    }

    const disconnected: DisconnectedComponent[] = components.map((nodes) => {
      const floorsTouched = new Set<number>();
      for (const id of nodes) {
        const match = ID_REGEX.Node.exec(id);
        if (match) {
          floorsTouched.add(parseInt(match[2], 10));
        }
      }
      return {
        floors: Array.from(floorsTouched).sort((a, b) => a - b),
        nodeCount: nodes.length,
        nodeSamples: nodes.slice(0, 5),
      };
    });

    return { ok: false, reason: 'DISCONNECTED', components: disconnected };
  }
}
