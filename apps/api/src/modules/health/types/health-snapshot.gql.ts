import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum HealthStatusGql {
  OK = 'ok',
  DEGRADED = 'degraded',
}

export enum DependencyStatusGql {
  OK = 'ok',
  DOWN = 'down',
}

registerEnumType(HealthStatusGql, {
  name: 'HealthStatus',
  description: 'Загальний статус сервісу.',
});

registerEnumType(DependencyStatusGql, {
  name: 'DependencyStatus',
  description: 'Статус залежності (наприклад БД).',
});

@ObjectType('HealthSnapshot', {
  description: 'Знімок стану сервісу та його залежностей.',
})
export class HealthSnapshotType {
  @Field(() => HealthStatusGql)
  status!: HealthStatusGql;

  @Field()
  service!: string;

  @Field()
  environment!: string;

  @Field(() => Int)
  uptimeSeconds!: number;

  @Field(() => DependencyStatusGql)
  db!: DependencyStatusGql;

  @Field()
  timestamp!: string;
}
