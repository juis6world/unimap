import type { FastifyRequest } from 'fastify';
import type { AppDataLoaders } from '@core/graphql/dataloader/dataloader.types';

export interface GqlContext {
  request: FastifyRequest;
  loaders: AppDataLoaders;
}
