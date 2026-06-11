import { SetMetadata } from '@nestjs/common';

export const ALLOW_GUEST_KEY = 'auth:allowGuest';

export const AllowGuest = (): MethodDecorator & ClassDecorator =>
  SetMetadata(ALLOW_GUEST_KEY, true);
