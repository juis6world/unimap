import { Module } from '@nestjs/common';
import { AdminMapsController } from '@modules/maps/controllers/admin-maps.controller';
import { MapsController } from '@modules/maps/controllers/maps.controller';
import { FLOOR_PARSER } from '@modules/maps/parsers/floor-parser.contract';
import { ParserRegistryService } from '@modules/maps/parsers/parser-registry.service';
import { SvgFloorParser } from '@modules/maps/parsers/svg/svg-floor-parser.service';
import { BuildingsRepository } from '@modules/maps/repositories/buildings.repository';
import { FloorsRepository } from '@modules/maps/repositories/floors.repository';
import { MapAssetsRepository } from '@modules/maps/repositories/map-assets.repository';
import { BuildingValidationService } from '@modules/maps/services/building-validation.service';
import { FloorValidationService } from '@modules/maps/services/floor-validation.service';
import { MapsAdminService } from '@modules/maps/services/maps-admin.service';
import { MapsQueryService } from '@modules/maps/services/maps-query.service';
import { RoomsModule } from '@modules/rooms/rooms.module';

@Module({
  imports: [RoomsModule],
  controllers: [AdminMapsController, MapsController],
  providers: [
    SvgFloorParser,
    {
      provide: FLOOR_PARSER,
      useFactory: (svgParser: SvgFloorParser) => [svgParser],
      inject: [SvgFloorParser],
    },
    ParserRegistryService,
    FloorValidationService,
    BuildingValidationService,
    BuildingsRepository,
    FloorsRepository,
    MapAssetsRepository,
    MapsAdminService,
    MapsQueryService,
  ],
  exports: [BuildingsRepository, FloorsRepository, MapAssetsRepository],
})
export class MapsModule {}
