export type HealthStatus = 'ok' | 'degraded';
export type DependencyStatus = 'ok' | 'down';

export interface HealthSnapshot {
  status: HealthStatus;
  service: string;
  environment: string;
  uptimeSeconds: number;
  db: DependencyStatus;
  timestamp: string;
}
