import type { ParsedFloor } from '@modules/maps/types/parsed-floor.types';

export const FLOOR_PARSER = Symbol('FLOOR_PARSER');

export interface FloorParserInput {
  readonly mime: string;
  readonly fileName: string;
}

export interface IFloorParser {
  canParse(input: FloorParserInput): boolean;
  parse(buffer: Buffer, input: FloorParserInput): Promise<ParsedFloor>;
}
