import { createHash } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { JSDOM } from 'jsdom';
import { ID_REGEX, ID_TYPE, SVG_MIME } from '@modules/maps/constants/maps.constants';
import type { FloorParserInput, IFloorParser } from '@modules/maps/parsers/floor-parser.contract';
import type { GraphEdge, GraphNode, GraphRoom } from '@modules/maps/types/graph.types';
import type { ParsedFloor } from '@modules/maps/types/parsed-floor.types';

const FORBIDDEN_TAG_PATTERNS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  { pattern: /<!DOCTYPE/i, reason: 'DOCTYPE declarations are not allowed' },
  { pattern: /<!ENTITY/i, reason: 'External entities are not allowed' },
  { pattern: /<script\b/i, reason: '<script> elements are not allowed' },
  { pattern: /<foreignObject\b/i, reason: '<foreignObject> elements are not allowed' },
  { pattern: /\son[a-z]+\s*=/i, reason: 'Inline event handler attributes are not allowed' },
  {
    pattern: /(?:xlink:href|href)\s*=\s*['"]?\s*(?:javascript|data:text\/html)/i,
    reason: 'Unsafe href values are not allowed',
  },
];

const DANGEROUS_DOM_TAGS = ['script', 'foreignObject', 'iframe', 'object', 'embed'];

@Injectable()
export class SvgFloorParser implements IFloorParser {
  canParse(input: FloorParserInput): boolean {
    const mime = input.mime.toLowerCase();
    if (mime === SVG_MIME || mime === 'application/svg+xml') {
      return true;
    }
    return input.fileName.toLowerCase().endsWith('.svg');
  }

  parse(buffer: Buffer, input: FloorParserInput): Promise<ParsedFloor> {
    return Promise.resolve(this.parseSync(buffer, input));
  }

  private parseSync(buffer: Buffer, input: FloorParserInput): ParsedFloor {
    const text = buffer.toString('utf8');
    this.assertSafeRawText(text);

    const dom = new JSDOM(text, { contentType: SVG_MIME });
    const doc = dom.window.document;

    this.assertSafeDom(doc);

    const buildingEl = doc.querySelector('g[data-name="building"]');
    if (!buildingEl) {
      throw new BadRequestException('SVG must contain <g data-name="building"> element');
    }
    const buildingCode = this.parseBuildingId(buildingEl.getAttribute('id'));
    const buildingName =
      buildingEl.getAttribute('data-label') ?? buildingEl.getAttribute('data-name') ?? undefined;
    const buildingAddress =
      buildingEl.getAttribute('data-adress') ??
      buildingEl.getAttribute('data-address') ??
      undefined;

    const floorEl = buildingEl.querySelector('g[data-name="floor"]');
    if (!floorEl) {
      throw new BadRequestException('SVG must contain <g data-name="floor"> inside building');
    }
    const { code: floorBuildingCode, number: floorNumber } = this.parseFloorId(
      floorEl.getAttribute('id'),
    );
    if (floorBuildingCode !== buildingCode) {
      throw new BadRequestException(
        `Floor id building part (${floorBuildingCode}) does not match building code (${buildingCode})`,
      );
    }
    const floorAttrNumber = parseInt(floorEl.getAttribute('data-floor') ?? '', 10);
    if (Number.isNaN(floorAttrNumber)) {
      throw new BadRequestException('Floor element must have data-floor attribute');
    }
    if (floorAttrNumber !== floorNumber) {
      throw new BadRequestException(
        `Floor data-floor (${floorAttrNumber}) does not match id (${floorNumber})`,
      );
    }
    const floorName = floorEl.getAttribute('data-name-label') ?? undefined;

    const rooms = this.extractRooms(floorEl);
    const nodes = this.extractNodes(floorEl);
    const edges = this.extractEdges(floorEl);

    const sha256 = createHash('sha256').update(buffer).digest('hex');

    return {
      building: {
        code: buildingCode,
        name: buildingName,
        address: buildingAddress,
      },
      floor: {
        number: floorNumber,
        name: floorName,
      },
      graph: { nodes, edges, rooms },
      sourceMeta: {
        format: 'svg',
        mime: input.mime,
        sha256,
        bytes: buffer.byteLength,
      },
    };
  }

  private assertSafeRawText(text: string): void {
    for (const { pattern, reason } of FORBIDDEN_TAG_PATTERNS) {
      if (pattern.test(text)) {
        throw new BadRequestException(`SVG rejected: ${reason}`);
      }
    }
  }

  private assertSafeDom(doc: Document): void {
    for (const tag of DANGEROUS_DOM_TAGS) {
      if (doc.getElementsByTagName(tag).length > 0) {
        throw new BadRequestException(`SVG rejected: <${tag}> elements are not allowed`);
      }
    }
    const all = doc.getElementsByTagName('*');
    for (let i = 0; i < all.length; i += 1) {
      const el = all[i];
      const attrs = el.attributes;
      for (let j = 0; j < attrs.length; j += 1) {
        const name = attrs[j].name.toLowerCase();
        if (name.startsWith('on')) {
          throw new BadRequestException('SVG rejected: inline event handlers are not allowed');
        }
        if (name === 'href' || name === 'xlink:href') {
          const value = attrs[j].value.trim().toLowerCase();
          if (value.startsWith('javascript:') || value.startsWith('data:text/html')) {
            throw new BadRequestException('SVG rejected: unsafe href value');
          }
        }
      }
    }
  }

  private parseBuildingId(id: string | null): string {
    if (!id) {
      throw new BadRequestException('Building element is missing id attribute');
    }
    const match = ID_REGEX.Building.exec(id);
    if (!match) {
      throw new BadRequestException(
        `Building id "${id}" does not match convention ${ID_TYPE.Building}-NN`,
      );
    }
    return match[1];
  }

  private parseFloorId(id: string | null): { code: string; number: number } {
    if (!id) {
      throw new BadRequestException('Floor element is missing id attribute');
    }
    const match = ID_REGEX.Floor.exec(id);
    if (!match) {
      throw new BadRequestException(
        `Floor id "${id}" does not match convention ${ID_TYPE.Floor}-NN-NN`,
      );
    }
    return { code: match[1], number: parseInt(match[2], 10) };
  }

  private extractRooms(floor: Element): GraphRoom[] {
    const elements = floor.querySelectorAll('g[data-name="room"]');
    const rooms: GraphRoom[] = [];
    elements.forEach((el) => {
      const id = el.getAttribute('id');
      if (!id) {
        return;
      }
      const keywordsAttr = el.getAttribute('data-keywords');
      const accessAttr = el.getAttribute('data-access');
      const primaryNodeAttr = el.getAttribute('data-node-id');
      const room: GraphRoom = {
        id,
        label: el.getAttribute('data-label') ?? undefined,
        category: el.getAttribute('data-category') ?? undefined,
        keywords:
          keywordsAttr && keywordsAttr.length > 0
            ? keywordsAttr
                .split(',')
                .map((k) => k.trim())
                .filter((k) => k.length > 0)
            : undefined,
        accessible:
          accessAttr === null
            ? undefined
            : accessAttr === 'true' || accessAttr === '1' || accessAttr === 'yes',
        primaryNodeId:
          primaryNodeAttr && primaryNodeAttr.length > 0 && primaryNodeAttr !== 'none'
            ? primaryNodeAttr
            : undefined,
      };
      rooms.push(room);
    });
    rooms.sort((a, b) => a.id.localeCompare(b.id));
    return rooms;
  }

  private extractNodes(floor: Element): GraphNode[] {
    const elements = floor.querySelectorAll('g[data-name="node"]');
    const nodes: GraphNode[] = [];
    elements.forEach((el) => {
      const id = el.getAttribute('id');
      if (!id) {
        return;
      }
      const type = el.getAttribute('data-type') ?? 'regular';
      const rawRoomId = el.getAttribute('data-room-id');
      const roomId =
        rawRoomId === null || rawRoomId === 'none' || rawRoomId === '' ? null : rawRoomId;
      const label = el.getAttribute('data-label') ?? undefined;
      const centroid = this.computeNodeCentroid(el);

      const node: GraphNode = {
        id,
        type,
        roomId,
        label,
        x: centroid?.x,
        y: centroid?.y,
      };
      nodes.push(node);
    });
    nodes.sort((a, b) => a.id.localeCompare(b.id));
    return nodes;
  }

  private computeNodeCentroid(group: Element): { x: number; y: number } | null {
    const child = this.findFirstShapeChild(group);
    if (!child) {
      return null;
    }
    const tag = child.tagName.toLowerCase();
    if (tag === 'rect') {
      const x = Number.parseFloat(child.getAttribute('x') ?? '');
      const y = Number.parseFloat(child.getAttribute('y') ?? '');
      const w = Number.parseFloat(child.getAttribute('width') ?? '');
      const h = Number.parseFloat(child.getAttribute('height') ?? '');
      if ([x, y, w, h].every(Number.isFinite)) {
        return { x: x + w / 2, y: y + h / 2 };
      }
      return null;
    }
    if (tag === 'circle' || tag === 'ellipse') {
      const cx = Number.parseFloat(child.getAttribute('cx') ?? '');
      const cy = Number.parseFloat(child.getAttribute('cy') ?? '');
      if (Number.isFinite(cx) && Number.isFinite(cy)) {
        return { x: cx, y: cy };
      }
      return null;
    }
    if (tag === 'polygon' || tag === 'polyline') {
      const points = child.getAttribute('points');
      if (!points) {
        return null;
      }
      return this.averagePoints(points);
    }
    return null;
  }

  private findFirstShapeChild(group: Element): Element | null {
    const shapeTags = new Set(['rect', 'circle', 'ellipse', 'polygon', 'polyline', 'path']);
    for (let i = 0; i < group.children.length; i += 1) {
      const child = group.children[i];
      if (shapeTags.has(child.tagName.toLowerCase())) {
        return child;
      }
    }
    return null;
  }

  private averagePoints(points: string): { x: number; y: number } | null {
    const tokens = points
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number.parseFloat);
    if (tokens.length < 2 || tokens.length % 2 !== 0) {
      return null;
    }
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    for (let i = 0; i + 1 < tokens.length; i += 2) {
      const x = tokens[i];
      const y = tokens[i + 1];
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
      }
      sumX += x;
      sumY += y;
      count += 1;
    }
    if (count === 0) {
      return null;
    }
    return { x: sumX / count, y: sumY / count };
  }

  private extractEdges(floor: Element): GraphEdge[] {
    const elements = floor.querySelectorAll('g[data-name="edge"]');
    const edges: GraphEdge[] = [];
    elements.forEach((el) => {
      const id = el.getAttribute('id');
      const nodesAttr = el.getAttribute('data-nodes-id');
      const weightAttr = el.getAttribute('data-weight');
      if (!id || !nodesAttr) {
        return;
      }
      const parts = nodesAttr.split(',').map((s) => s.trim());
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        throw new BadRequestException(
          `Edge "${id}" data-nodes-id must contain two node ids separated by comma`,
        );
      }
      const weight = weightAttr === null ? 1 : Number.parseFloat(weightAttr);
      if (!Number.isFinite(weight) || weight < 0) {
        throw new BadRequestException(`Edge "${id}" has invalid data-weight "${weightAttr}"`);
      }
      edges.push({ id, from: parts[0], to: parts[1], weight });
    });
    edges.sort((a, b) => a.id.localeCompare(b.id));
    return edges;
  }
}
