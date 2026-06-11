import { Inject, Injectable, UnsupportedMediaTypeException } from '@nestjs/common';
import { lookup as lookupMime } from 'mime-types';
import {
  FLOOR_PARSER,
  type FloorParserInput,
  type IFloorParser,
} from '@modules/maps/parsers/floor-parser.contract';

export interface ResolveParserInput {
  readonly mime: string | undefined;
  readonly fileName: string;
}

@Injectable()
export class ParserRegistryService {
  constructor(@Inject(FLOOR_PARSER) private readonly parsers: IFloorParser[]) {}

  resolve(input: ResolveParserInput): IFloorParser {
    const mime =
      (input.mime?.split(';')[0]?.trim() ?? '').toLowerCase() || this.guessMime(input.fileName);
    const parserInput: FloorParserInput = { mime, fileName: input.fileName };
    const parser = this.parsers.find((p) => p.canParse(parserInput));
    if (!parser) {
      throw new UnsupportedMediaTypeException(
        `No floor parser registered for "${input.fileName}" (mime: "${mime}")`,
      );
    }
    return parser;
  }

  private guessMime(fileName: string): string {
    const guess = lookupMime(fileName);
    return typeof guess === 'string' ? guess.toLowerCase() : 'application/octet-stream';
  }
}
