import { Module } from '@nestjs/common';
import { GraphQLModule as NestGraphQLModule } from '@nestjs/graphql';
import { MercuriusDriver, MercuriusDriverConfig } from '@nestjs/mercurius';
import { join } from 'node:path';
import type { FastifyRequest } from 'fastify';
import { EnvService } from '@core/config/env.service';
import { createDataLoaders } from '@core/graphql/dataloader/dataloader.factory';
import type { GqlContext } from '@core/graphql/graphql.context';

@Module({
  imports: [
    NestGraphQLModule.forRootAsync<MercuriusDriverConfig>({
      driver: MercuriusDriver,
      inject: [EnvService],
      useFactory: (envService: EnvService) => {
        const isProd = envService.get('NODE_ENV') === 'production';

        return {
          autoSchemaFile: join(process.cwd(), 'src', 'schema.gql'),
          sortSchema: true,
          graphiql: !isProd,
          path: '/graphql',
          context: (request: FastifyRequest): GqlContext => ({
            request,
            loaders: createDataLoaders(),
          }),
        };
      },
    }),
  ],
})
export class GraphqlModule {}
