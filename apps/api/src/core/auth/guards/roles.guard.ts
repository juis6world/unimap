import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { ROLES_KEY } from '@core/auth/decorators/roles.decorator';
import type { UserRole } from '@core/database/schema/enums';

import '@core/auth/types/fastify-request.augment';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const authContext = request.authContext;
    if (!authContext) {
      throw new ForbiddenException('Forbidden');
    }

    if (!requiredRoles.includes(authContext.role)) {
      throw new ForbiddenException('Insufficient role');
    }

    return true;
  }
}
