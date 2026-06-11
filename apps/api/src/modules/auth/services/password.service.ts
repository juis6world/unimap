import { Injectable } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { EnvService } from '@core/config/env.service';

@Injectable()
export class PasswordService {
  constructor(private readonly envService: EnvService) {}

  async hashPassword(plain: string): Promise<string> {
    const cost = this.envService.get('BCRYPT_PASSWORD_COST');
    return bcrypt.hash(plain, cost);
  }

  async verifyPassword(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }

  async hashToken(rawToken: string): Promise<string> {
    const cost = this.envService.get('BCRYPT_TOKEN_COST');
    return bcrypt.hash(rawToken, cost);
  }

  async verifyTokenHash(rawToken: string, hash: string): Promise<boolean> {
    return bcrypt.compare(rawToken, hash);
  }
}
