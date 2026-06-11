import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';
import { AllowGuest } from '@core/auth/decorators/allow-guest.decorator';
import { CurrentUser } from '@core/auth/decorators/current-user.decorator';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { FindPathBodyDto } from '@modules/wayfinding/dtos/find-path-body.dto';
import { ShortestPathService } from '@modules/wayfinding/services/shortest-path.service';

@Controller('maps')
@AllowGuest()
export class WayfindingController {
  constructor(private readonly shortestPath: ShortestPathService) {}

  @Throttle({ default: { ttl: seconds(60), limit: 60 } })
  @Post('buildings/:code/path')
  @HttpCode(HttpStatus.OK)
  async findPath(
    @Param('code') buildingCode: string,
    @Body() body: FindPathBodyDto,
    @CurrentUser() authContext: AuthContext | undefined,
  ): Promise<unknown> {
    const userId = authContext && authContext.kind === 'authenticated' ? authContext.userId : null;
    const result = await this.shortestPath.find({
      buildingCode,
      fromRoomCode: body.from,
      toRoomCode: body.to,
      userId,
      record: body.record ?? true,
    });
    return result;
  }
}
