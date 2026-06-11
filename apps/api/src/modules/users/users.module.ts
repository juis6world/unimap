import { Module } from '@nestjs/common';
import { AdminUsersController } from '@modules/users/controllers/admin-users.controller';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { UsersService } from '@modules/users/services/users.service';

@Module({
  controllers: [AdminUsersController],
  providers: [UsersRepository, UsersService],
  exports: [UsersService],
})
export class UsersModule {}
