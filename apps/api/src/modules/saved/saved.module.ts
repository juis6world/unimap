import { Module } from '@nestjs/common';
import { SavedController } from '@modules/saved/controllers/saved.controller';
import { SavedRoomsRepository } from '@modules/saved/repositories/saved-rooms.repository';
import { SavedRoutesRepository } from '@modules/saved/repositories/saved-routes.repository';
import { SavedService } from '@modules/saved/services/saved.service';

@Module({
  controllers: [SavedController],
  providers: [SavedRoomsRepository, SavedRoutesRepository, SavedService],
  exports: [SavedService],
})
export class SavedModule {}
