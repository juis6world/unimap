import { Global, Module } from '@nestjs/common';
import { CookieService } from '@core/cookies/cookie.service';

@Global()
@Module({
  providers: [CookieService],
  exports: [CookieService],
})
export class CookieModule {}
