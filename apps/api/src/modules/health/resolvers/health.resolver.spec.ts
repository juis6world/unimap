import { Test, TestingModule } from '@nestjs/testing';
import { mock, MockProxy } from 'jest-mock-extended';
import { HealthService } from '@modules/health/services/health.service';
import { HealthResolver } from '@modules/health/resolvers/health.resolver';
import type { HealthSnapshot } from '@modules/health/types/health-status.type';

describe('HealthResolver', () => {
  let healthResolver: HealthResolver;
  let healthService: MockProxy<HealthService>;

  beforeEach(async () => {
    healthService = mock<HealthService>();

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [HealthResolver, { provide: HealthService, useValue: healthService }],
    }).compile();

    healthResolver = moduleRef.get(HealthResolver);
  });

  describe('health (Query)', () => {
    it('повертає snapshot зі status=ok коли БД доступна', async () => {
      // Arrange
      const snapshot: HealthSnapshot = {
        status: 'ok',
        service: 'unimap-api',
        environment: 'test',
        uptimeSeconds: 5,
        db: 'ok',
        timestamp: '2026-01-01T00:00:00.000Z',
      };
      healthService.getSnapshot.mockResolvedValue(snapshot);

      // Act
      const result = await healthResolver.health();

      // Assert
      expect(result).toEqual(snapshot);
      expect(healthService.getSnapshot).toHaveBeenCalledTimes(1);
    });

    it('повертає snapshot зі status=degraded коли БД недоступна', async () => {
      // Arrange
      const snapshot: HealthSnapshot = {
        status: 'degraded',
        service: 'unimap-api',
        environment: 'test',
        uptimeSeconds: 12,
        db: 'down',
        timestamp: '2026-01-01T00:00:00.000Z',
      };
      healthService.getSnapshot.mockResolvedValue(snapshot);

      // Act
      const result = await healthResolver.health();

      // Assert
      expect(result.status).toBe('degraded');
      expect(result.db).toBe('down');
      expect(healthService.getSnapshot).toHaveBeenCalledTimes(1);
    });
  });
});
