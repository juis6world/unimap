import { Test, TestingModule } from '@nestjs/testing';
import { mock, MockProxy } from 'jest-mock-extended';
import { EnvService } from '@core/config/env.service';
import { DatabaseService } from '@core/database/database.service';
import { HealthService } from '@modules/health/services/health.service';

describe('HealthService', () => {
  let healthService: HealthService;
  let envService: MockProxy<EnvService>;
  let databaseService: MockProxy<DatabaseService>;

  beforeEach(async () => {
    envService = mock<EnvService>();
    databaseService = mock<DatabaseService>();

    envService.get.mockImplementation((key) => {
      if (key === 'NODE_ENV') return 'test';
      if (key === 'PORT') return 3000;
      if (key === 'CORS_ORIGIN') return 'http://localhost:3001';
      if (key === 'DATABASE_URL') return 'postgresql://test@localhost/test';
      throw new Error(`unexpected key: ${String(key)}`);
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: EnvService, useValue: envService },
        { provide: DatabaseService, useValue: databaseService },
      ],
    }).compile();

    healthService = moduleRef.get(HealthService);
  });

  describe('getSnapshot', () => {
    it('повертає status=ok коли ping БД повертає ok', async () => {
      // Arrange
      databaseService.ping.mockResolvedValue('ok');

      // Act
      const snapshot = await healthService.getSnapshot();

      // Assert
      expect(snapshot.status).toBe('ok');
      expect(snapshot.db).toBe('ok');
      expect(snapshot.service).toBe('unimap-api');
      expect(snapshot.environment).toBe('test');
      expect(snapshot.uptimeSeconds).toBeGreaterThanOrEqual(0);
      expect(snapshot.timestamp).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      expect(databaseService.ping).toHaveBeenCalledTimes(1);
    });

    it('повертає status=degraded коли ping БД повертає down', async () => {
      // Arrange
      databaseService.ping.mockResolvedValue('down');

      // Act
      const snapshot = await healthService.getSnapshot();

      // Assert
      expect(snapshot.status).toBe('degraded');
      expect(snapshot.db).toBe('down');
      expect(databaseService.ping).toHaveBeenCalledTimes(1);
    });
  });
});
