import { RequestMethod } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from '@/app.module';
import { DatabaseService } from '@core/database/database.service';

const HEALTH_GQL_QUERY = `
  query HealthQuery {
    health {
      status
      service
      environment
      uptimeSeconds
      db
      timestamp
    }
  }
`;

describe('Health (e2e)', () => {
  let app: NestFastifyApplication;
  let databaseServiceStub: { ping: jest.Mock };

  beforeAll(async () => {
    // Arrange: env + підміна DatabaseService, щоб не потрібен живий Postgres.
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
    databaseServiceStub = { ping: jest.fn() };

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DatabaseService)
      .useValue(databaseServiceStub)
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.setGlobalPrefix('api', {
      exclude: [{ path: 'graphql', method: RequestMethod.ALL }],
    });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('REST GET /api/health', () => {
    it('повертає 200 та status=ok коли БД ok', async () => {
      // Arrange
      databaseServiceStub.ping.mockResolvedValue('ok');

      // Act
      const response = await app.inject({ method: 'GET', url: '/api/health' });

      // Assert
      expect(response.statusCode).toBe(200);
      const body: Record<string, unknown> = response.json();
      expect(body.status).toBe('ok');
      expect(body.service).toBe('unimap-api');
      expect(body.db).toBe('ok');
      expect(typeof body.timestamp).toBe('string');
    });

    it('повертає 200 та status=degraded коли БД down', async () => {
      // Arrange
      databaseServiceStub.ping.mockResolvedValue('down');

      // Act
      const response = await app.inject({ method: 'GET', url: '/api/health' });

      // Assert
      expect(response.statusCode).toBe(200);
      const body: Record<string, unknown> = response.json();
      expect(body.status).toBe('degraded');
      expect(body.db).toBe('down');
    });
  });

  describe('GraphQL POST /graphql query.health', () => {
    // GraphQL convention: enum-и серіалізуються в SCREAMING_CASE (за TS enum keys).
    // REST лишається з lowercase значеннями.
    it('повертає health з status=OK коли БД ok', async () => {
      // Arrange
      databaseServiceStub.ping.mockResolvedValue('ok');

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/graphql',
        headers: { 'content-type': 'application/json' },
        payload: JSON.stringify({ query: HEALTH_GQL_QUERY }),
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const body: { data?: { health: Record<string, unknown> }; errors?: unknown[] } =
        response.json();
      expect(body.errors).toBeUndefined();
      expect(body.data?.health.status).toBe('OK');
      expect(body.data?.health.service).toBe('unimap-api');
      expect(body.data?.health.db).toBe('OK');
      expect(typeof body.data?.health.timestamp).toBe('string');
    });

    it('повертає health з status=DEGRADED коли БД down', async () => {
      // Arrange
      databaseServiceStub.ping.mockResolvedValue('down');

      // Act
      const response = await app.inject({
        method: 'POST',
        url: '/graphql',
        headers: { 'content-type': 'application/json' },
        payload: JSON.stringify({ query: HEALTH_GQL_QUERY }),
      });

      // Assert
      expect(response.statusCode).toBe(200);
      const body: { data?: { health: Record<string, unknown> }; errors?: unknown[] } =
        response.json();
      expect(body.errors).toBeUndefined();
      expect(body.data?.health.status).toBe('DEGRADED');
      expect(body.data?.health.db).toBe('DOWN');
    });
  });
});
