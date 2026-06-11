import { BadRequestException, Injectable } from '@nestjs/common';
import { ID_REGEX, INTER_FLOOR_TOKEN } from '@modules/maps/constants/maps.constants';
import type { GraphEdge, GraphNode, GraphRoom } from '@modules/maps/types/graph.types';
import type { ParsedFloor } from '@modules/maps/types/parsed-floor.types';

@Injectable()
export class FloorValidationService {
  validate(parsed: ParsedFloor): void {
    const { building, floor, graph } = parsed;
    const floorToken = String(floor.number).padStart(2, '0');

    if (!/^\d{2}$/.test(building.code)) {
      throw new BadRequestException(
        `Building code "${building.code}" must be a 2-digit zero-padded number`,
      );
    }

    if (graph.nodes.length === 0) {
      throw new BadRequestException('Floor has no nodes');
    }

    this.checkRoomIds(graph.rooms, building.code, floorToken);
    this.checkNodeIds(graph.nodes, building.code, floorToken);
    this.checkEdgeIds(graph.edges, building.code, floorToken);

    const nodeIds = new Set(graph.nodes.map((n) => n.id));
    this.checkEdgeReferences(graph.edges, nodeIds);
    this.checkRoomReferences(graph.nodes, graph.rooms);
    this.checkIntraFloorConnectivity(graph.nodes, graph.edges);
  }

  private checkRoomIds(
    rooms: readonly GraphRoom[],
    buildingCode: string,
    floorToken: string,
  ): void {
    for (const room of rooms) {
      const match = ID_REGEX.Room.exec(room.id);
      if (!match) {
        throw new BadRequestException(
          `Room id "${room.id}" does not match convention 33-NN-NN-NNN`,
        );
      }
      if (match[1] !== buildingCode) {
        throw new BadRequestException(
          `Room "${room.id}" building code (${match[1]}) does not match floor building (${buildingCode})`,
        );
      }
      if (match[2] !== floorToken) {
        throw new BadRequestException(
          `Room "${room.id}" floor (${match[2]}) does not match floor number (${floorToken})`,
        );
      }
    }
  }

  private checkNodeIds(
    nodes: readonly GraphNode[],
    buildingCode: string,
    floorToken: string,
  ): void {
    for (const node of nodes) {
      const match = ID_REGEX.Node.exec(node.id);
      if (!match) {
        throw new BadRequestException(
          `Node id "${node.id}" does not match convention 31-NN-NN-NNN`,
        );
      }
      if (match[1] !== buildingCode) {
        throw new BadRequestException(
          `Node "${node.id}" building code (${match[1]}) does not match floor building (${buildingCode})`,
        );
      }
      if (match[2] !== floorToken && match[2] !== INTER_FLOOR_TOKEN) {
        throw new BadRequestException(
          `Node "${node.id}" floor (${match[2]}) must be either ${floorToken} or ${INTER_FLOOR_TOKEN} (inter-floor)`,
        );
      }
    }
  }

  private checkEdgeIds(
    edges: readonly GraphEdge[],
    buildingCode: string,
    floorToken: string,
  ): void {
    for (const edge of edges) {
      const match = ID_REGEX.Edge.exec(edge.id);
      if (!match) {
        throw new BadRequestException(
          `Edge id "${edge.id}" does not match convention 32-NN-NN-NNN`,
        );
      }
      if (match[1] !== buildingCode) {
        throw new BadRequestException(
          `Edge "${edge.id}" building code (${match[1]}) does not match floor building (${buildingCode})`,
        );
      }
      if (match[2] !== floorToken) {
        throw new BadRequestException(
          `Edge "${edge.id}" floor (${match[2]}) does not match floor number (${floorToken})`,
        );
      }
    }
  }

  private checkEdgeReferences(edges: readonly GraphEdge[], nodeIds: ReadonlySet<string>): void {
    for (const edge of edges) {
      if (!nodeIds.has(edge.from)) {
        throw new BadRequestException(`Edge "${edge.id}" references unknown node "${edge.from}"`);
      }
      if (!nodeIds.has(edge.to)) {
        throw new BadRequestException(`Edge "${edge.id}" references unknown node "${edge.to}"`);
      }
      if (edge.from === edge.to) {
        throw new BadRequestException(`Edge "${edge.id}" connects node to itself`);
      }
    }
  }

  private checkRoomReferences(nodes: readonly GraphNode[], rooms: readonly GraphRoom[]): void {
    const roomIds = new Set(rooms.map((r) => r.id));
    for (const node of nodes) {
      if (node.roomId !== null && !roomIds.has(node.roomId)) {
        throw new BadRequestException(`Node "${node.id}" references unknown room "${node.roomId}"`);
      }
    }
  }

  private checkIntraFloorConnectivity(
    nodes: readonly GraphNode[],
    edges: readonly GraphEdge[],
  ): void {
    if (nodes.length <= 1) {
      return;
    }
    const adj = new Map<string, string[]>();
    for (const n of nodes) {
      adj.set(n.id, []);
    }
    for (const e of edges) {
      adj.get(e.from)?.push(e.to);
      adj.get(e.to)?.push(e.from);
    }
    const visited = new Set<string>();
    const queue: string[] = [nodes[0].id];
    visited.add(nodes[0].id);
    while (queue.length > 0) {
      const current = queue.shift() as string;
      const neighbors = adj.get(current) ?? [];
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    if (visited.size !== nodes.length) {
      const unreached = nodes.filter((n) => !visited.has(n.id)).slice(0, 5);
      throw new BadRequestException(
        `Floor graph is not connected: ${unreached.length} of ${nodes.length} nodes unreachable; samples: [${unreached.map((n) => n.id).join(', ')}]`,
      );
    }
  }
}
