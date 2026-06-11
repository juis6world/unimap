import { Module } from '@nestjs/common';
import { HistoryModule } from '@modules/history/history.module';
import { MapsModule } from '@modules/maps/maps.module';
import { RoomsModule } from '@modules/rooms/rooms.module';
import { WayfindingController } from '@modules/wayfinding/controllers/wayfinding.controller';
import { BuildingGraphLoaderService } from '@modules/wayfinding/services/building-graph-loader.service';
import { ShortestPathService } from '@modules/wayfinding/services/shortest-path.service';

@Module({
  imports: [MapsModule, RoomsModule, HistoryModule],
  controllers: [WayfindingController],
  providers: [BuildingGraphLoaderService, ShortestPathService],
  exports: [ShortestPathService],
})
export class WayfindingModule {}
