import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger, RequestMethod } from '@nestjs/common';
import fastifyCookie from '@fastify/cookie';
import fastifyMultipart from '@fastify/multipart';
import { AppModule } from '@/app.module';
import { EnvService } from '@core/config/env.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());
  const envService = app.get(EnvService);

  await app.register(fastifyCookie, {
    secret: envService.get('COOKIE_SECRET'),
  });

  await app.register(fastifyMultipart, {
    limits: {
      fileSize: envService.get('MAP_UPLOAD_MAX_BYTES'),
      files: 1,
      fields: 16,
      headerPairs: 200,
    },
  });

  app.setGlobalPrefix('api', {
    exclude: [{ path: 'graphql', method: RequestMethod.ALL }],
  });
  // Pipe/filter/interceptor are registered via DI in CoreModule (APP_PIPE,
  // APP_FILTER, APP_INTERCEPTOR) so they can inject the audit logger.
  app.enableShutdownHooks();

  const corsOrigins = envService
    .get('CORS_ORIGIN')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
  app.enableCors({
    origin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
    credentials: true,
    // @fastify/cors defaults to GET,HEAD,POST only — browsers would block
    // every DELETE/PATCH/PUT at the preflight stage without this list.
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  });

  const port = envService.get('PORT');
  await app.listen(port, '0.0.0.0');

  const logger = new Logger('Bootstrap');
  logger.log(`Fastify is running on http://localhost:${port}/api`);
}

void bootstrap();
