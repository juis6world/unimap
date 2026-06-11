import { Controller, Get, Param, Query } from '@nestjs/common';
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { ROOMS_ROUTE_PREFIX } from '@modules/rooms/constants/rooms.constants';
import { SearchRoomsQueryDto } from '@modules/rooms/dtos/search-rooms-query.dto';
import { RoomsQueryService } from '@modules/rooms/services/rooms-query.service';

@Controller(ROOMS_ROUTE_PREFIX)
@AllowGuest()
export class RoomsController {
  constructor(private readonly queryService: RoomsQueryService) {}

  @Get('categories')
  async listCategories(): Promise<{ categories: string[] }> {
    const categories = await this.queryService.listCategoriesLive();
    return { categories };
  }

  @Get('search')
  async search(@Query() query: SearchRoomsQueryDto): Promise<unknown> {
    const categories = normalizeCategories(query.category);
    const page = await this.queryService.search({
      q: query.q,
      buildingCode: query.buildingCode,
      categories,
      limit: query.limit,
      offset: query.offset,
    });
    return page;
  }

  @Get(':buildingCode/:codeId')
  async getRoomDetails(
    @Param('buildingCode') buildingCode: string,
    @Param('codeId') codeId: string,
  ): Promise<unknown> {
    return this.queryService.getRoomDetails(buildingCode, codeId);
  }
}

function normalizeCategories(value: string | string[] | undefined): string[] | undefined {
  if (!value) {
    return undefined;
  }
  const list = Array.isArray(value) ? value : [value];
  const cleaned = list.map((c) => c.trim()).filter((c) => c.length > 0);
  return cleaned.length > 0 ? Array.from(new Set(cleaned)) : undefined;
}
