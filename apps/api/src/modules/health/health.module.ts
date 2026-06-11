import { Module } from '@nestjs/common';
import { HealthController } from '@modules/health/controllers/health.controller';
import { HealthResolver } from '@modules/health/resolvers/health.resolver';
import { HealthService } from '@modules/health/services/health.service';

@Module({
  controllers: [HealthController],
  providers: [HealthService, HealthResolver],
})
export class HealthModule {}
