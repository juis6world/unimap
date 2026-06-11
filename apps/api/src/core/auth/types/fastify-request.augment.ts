import 'fastify';
import type { AuthContext } from '@core/auth/types/auth-context.type';

declare module 'fastify' {
  interface FastifyRequest {
    authContext?: AuthContext;
  }
}
