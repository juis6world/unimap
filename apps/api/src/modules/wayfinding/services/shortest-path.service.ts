import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { HistoryService } from '@modules/history/services/history.service';
import { RoomsRepository } from '@modules/rooms/repositories/rooms.repository';
import { BuildingGraphLoaderService } from '@modules/wayfinding/services/building-graph-loader.service';
import type {
  BuildingCombinedGraph,
  PathNodeMeta,
} from '@modules/wayfinding/types/path-graph.types';
import { BinaryMinHeap } from '@modules/wayfinding/utils/binary-heap';

export interface FindPathInput {
  readonly buildingCode: string;
  readonly fromRoomCode: string;
  readonly toRoomCode: string;
  readonly userId?: string | null;
  /** false = replay of an existing route — skip history recording. */
  readonly record?: boolean;
}

export interface PathStep {
  readonly nodeId: string;
  readonly floor: number;
  readonly weightFromPrev: number;
}

export interface FindPathResult {
  readonly buildingCode: string;
  readonly fromRoomCode: string;
  readonly toRoomCode: string;
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly totalDistance: number;
  readonly hops: number;
  readonly floorsTraversed: readonly number[];
  readonly steps: readonly PathStep[];
}

@Injectable()
export class ShortestPathService {
  constructor(
    private readonly graphLoader: BuildingGraphLoaderService,
    private readonly roomsRepo: RoomsRepository,
    private readonly historyService: HistoryService,
  ) {}

  async find(input: FindPathInput): Promise<FindPathResult> {
    if (input.fromRoomCode === input.toRoomCode) {
      throw new BadRequestException('"from" and "to" room codes must differ');
    }

    const fromRoom = await this.roomsRepo.findByCode(input.buildingCode, input.fromRoomCode, {
      liveOnly: true,
    });
    const toRoom = await this.roomsRepo.findByCode(input.buildingCode, input.toRoomCode, {
      liveOnly: true,
    });
    if (!fromRoom) {
      throw new NotFoundException(
        `Source room "${input.fromRoomCode}" in building "${input.buildingCode}" not found or building not published`,
      );
    }
    if (!toRoom) {
      throw new NotFoundException(
        `Destination room "${input.toRoomCode}" in building "${input.buildingCode}" not found or building not published`,
      );
    }
    if (!fromRoom.room.primaryNodeId) {
      throw new BadRequestException(
        `Source room "${input.fromRoomCode}" has no primary navigation node`,
      );
    }
    if (!toRoom.room.primaryNodeId) {
      throw new BadRequestException(
        `Destination room "${input.toRoomCode}" has no primary navigation node`,
      );
    }

    const graph = await this.graphLoader.load(input.buildingCode, { liveOnly: true });

    const start = fromRoom.room.primaryNodeId;
    const goal = toRoom.room.primaryNodeId;
    if (!graph.nodes.has(start)) {
      throw new BadRequestException(
        `Source room navigation node "${start}" is not present in active graph`,
      );
    }
    if (!graph.nodes.has(goal)) {
      throw new BadRequestException(
        `Destination room navigation node "${goal}" is not present in active graph`,
      );
    }

    const path = this.aStar(graph, start, goal);
    if (!path) {
      throw new NotFoundException(
        `No route exists between "${start}" and "${goal}" in building "${input.buildingCode}"`,
      );
    }

    const steps: PathStep[] = path.steps.map((step) => ({
      nodeId: step.id,
      floor: step.floor,
      weightFromPrev: step.weightFromPrev,
    }));

    const floorsTouched = new Set<number>();
    for (const step of steps) {
      floorsTouched.add(step.floor);
    }

    const floorsTraversed = Array.from(floorsTouched).sort((a, b) => a - b);
    if (input.userId && input.record !== false) {
      await this.historyService.recordPathQuery({
        userId: input.userId,
        buildingCode: input.buildingCode,
        fromRoomCode: input.fromRoomCode,
        toRoomCode: input.toRoomCode,
        totalDistance: path.totalDistance,
        floorsTraversed,
      });
    }

    return {
      buildingCode: input.buildingCode,
      fromRoomCode: input.fromRoomCode,
      toRoomCode: input.toRoomCode,
      fromNodeId: start,
      toNodeId: goal,
      totalDistance: path.totalDistance,
      hops: Math.max(0, steps.length - 1),
      floorsTraversed,
      steps,
    };
  }

  private aStar(
    graph: BuildingCombinedGraph,
    start: string,
    goal: string,
  ): {
    totalDistance: number;
    steps: Array<{ id: string; floor: number; weightFromPrev: number }>;
  } | null {
    const goalMeta = graph.nodes.get(goal);
    if (!goalMeta) {
      return null;
    }

    const gScore = new Map<string, number>();
    const cameFrom = new Map<string, { from: string; weight: number }>();
    const closed = new Set<string>();

    const heap = new BinaryMinHeap<string>();
    gScore.set(start, 0);
    heap.push(start, this.heuristic(graph.nodes.get(start) ?? null, goalMeta));

    while (heap.size > 0) {
      const current = heap.pop();
      if (current === undefined) {
        break;
      }
      if (current === goal) {
        return this.reconstructPath(graph, cameFrom, current);
      }
      if (closed.has(current)) {
        continue;
      }
      closed.add(current);

      const currentG = gScore.get(current) ?? Number.POSITIVE_INFINITY;
      const neighbors = graph.adjacency.get(current) ?? [];
      for (const edge of neighbors) {
        if (closed.has(edge.to)) {
          continue;
        }
        const tentativeG = currentG + edge.weight;
        const knownG = gScore.get(edge.to) ?? Number.POSITIVE_INFINITY;
        if (tentativeG < knownG) {
          gScore.set(edge.to, tentativeG);
          cameFrom.set(edge.to, { from: current, weight: edge.weight });
          const f = tentativeG + this.heuristic(graph.nodes.get(edge.to) ?? null, goalMeta);
          heap.push(edge.to, f);
        }
      }
    }

    return null;
  }

  private heuristic(node: PathNodeMeta | null, goal: PathNodeMeta): number {
    if (!node || node.x === null || node.y === null || goal.x === null || goal.y === null) {
      return 0;
    }
    const dx = node.x - goal.x;
    const dy = node.y - goal.y;
    return Math.hypot(dx, dy);
  }

  private reconstructPath(
    graph: BuildingCombinedGraph,
    cameFrom: ReadonlyMap<string, { from: string; weight: number }>,
    end: string,
  ): {
    totalDistance: number;
    steps: Array<{ id: string; floor: number; weightFromPrev: number }>;
  } {
    const reverseSteps: Array<{ id: string; floor: number; weightFromPrev: number }> = [];
    let cursor = end;
    let totalDistance = 0;

    const cursorMeta = graph.nodes.get(cursor);
    reverseSteps.push({
      id: cursor,
      floor: cursorMeta?.floor ?? 0,
      weightFromPrev: 0,
    });

    while (cameFrom.has(cursor)) {
      const link = cameFrom.get(cursor);
      if (!link) {
        break;
      }
      totalDistance += link.weight;
      const parentMeta = graph.nodes.get(link.from);
      const lastIdx = reverseSteps.length - 1;
      reverseSteps[lastIdx] = { ...reverseSteps[lastIdx], weightFromPrev: link.weight };
      reverseSteps.push({
        id: link.from,
        floor: parentMeta?.floor ?? 0,
        weightFromPrev: 0,
      });
      cursor = link.from;
    }

    reverseSteps.reverse();
    return { totalDistance, steps: reverseSteps };
  }
}
