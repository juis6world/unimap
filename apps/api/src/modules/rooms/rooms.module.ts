import { Module } from '@nestjs/common';
import { AdminRoomsController } from '@modules/rooms/controllers/admin-rooms.controller';
import { RoomsController } from '@modules/rooms/controllers/rooms.controller';
import { RoomsRepository } from '@modules/rooms/repositories/rooms.repository';
import { RoomsQueryService } from '@modules/rooms/services/rooms-query.service';
import { RoomsSyncService } from '@modules/rooms/services/rooms-sync.service';

@Module({
  controllers: [RoomsController, AdminRoomsController],
  providers: [RoomsRepository, RoomsSyncService, RoomsQueryService],
  exports: [RoomsRepository, RoomsSyncService, RoomsQueryService],
})
export class RoomsModule {}
