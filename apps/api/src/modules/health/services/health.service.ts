import { Injectable } from '@nestjs/common';
import { EnvService } from '@core/config/env.service';
import { DatabaseService } from '@core/database/database.service';
import { HEALTH_SERVICE_NAME } from '@modules/health/constants/health.constants';
import { HealthSnapshot } from '@modules/health/types/health-status.type';

@Injectable()
export class HealthService {
  constructor(
    private readonly envService: EnvService,
    private readonly databaseService: DatabaseService,
  ) {}

  async getSnapshot(): Promise<HealthSnapshot> {
    const db = await this.databaseService.ping();

    return {
      status: db === 'ok' ? 'ok' : 'degraded',
      service: HEALTH_SERVICE_NAME,
      environment: this.envService.get('NODE_ENV'),
      uptimeSeconds: Math.round(process.uptime()),
      db,
      timestamp: new Date().toISOString(),
    };
  }
}
