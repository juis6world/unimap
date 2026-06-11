import { Controller, Get } from '@nestjs/common';
import { Public } from '@core/auth/decorators/public.decorator';
import { HEALTH_ROUTE } from '@modules/health/constants/health.constants';
import { HealthResponseDto } from '@modules/health/dtos/health-response.dto';
import { HealthService } from '@modules/health/services/health.service';

@Public()
@Controller(HEALTH_ROUTE)
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getHealth(): Promise<HealthResponseDto> {
    return this.healthService.getSnapshot();
  }
}
