import { Query, Resolver } from '@nestjs/graphql';
import { Public } from '@core/auth/decorators/public.decorator';
import { HealthService } from '@modules/health/services/health.service';
import { HealthSnapshotType } from '@modules/health/types/health-snapshot.gql';

@Public()
@Resolver(() => HealthSnapshotType)
export class HealthResolver {
  constructor(private readonly healthService: HealthService) {}

  @Query(() => HealthSnapshotType, {
    name: 'health',
    description: 'Поточний знімок стану сервісу та залежностей.',
  })
  health(): Promise<HealthSnapshotType> {
    return this.healthService.getSnapshot() as Promise<HealthSnapshotType>;
  }
}
