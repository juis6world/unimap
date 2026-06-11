import { Module } from '@nestjs/common';
import { HistoryController } from '@modules/history/controllers/history.controller';
import { PathHistoryRepository } from '@modules/history/repositories/path-history.repository';
import { RoomSearchHistoryRepository } from '@modules/history/repositories/room-search-history.repository';
import { HistoryService } from '@modules/history/services/history.service';

@Module({
  controllers: [HistoryController],
  providers: [RoomSearchHistoryRepository, PathHistoryRepository, HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
