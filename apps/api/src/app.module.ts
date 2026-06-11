import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { CoreModule } from '@core/core.module';
import { EnvService } from '@core/config/env.service';
import { GraphqlModule } from '@core/graphql/graphql.module';
import { AuthModule } from '@modules/auth/auth.module';
import { ClientLogsModule } from '@modules/client-logs/client-logs.module';
import { EventsModule } from '@modules/events/events.module';
import { HealthModule } from '@modules/health/health.module';
import { HistoryModule } from '@modules/history/history.module';
import { MapsModule } from '@modules/maps/maps.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { RoomsModule } from '@modules/rooms/rooms.module';
import { SavedModule } from '@modules/saved/saved.module';
import { UsersModule } from '@modules/users/users.module';
import { WayfindingModule } from '@modules/wayfinding/wayfinding.module';

@Module({
  imports: [
    CoreModule,
    ThrottlerModule.forRootAsync({
      inject: [EnvService],
      useFactory: (envService: EnvService) => ({
        throttlers: [
          {
            ttl: envService.get('THROTTLE_TTL_MS'),
            limit: envService.get('THROTTLE_LIMIT'),
          },
        ],
      }),
    }),
    NotificationsModule,
    UsersModule,
    AuthModule,
    HistoryModule,
    MapsModule,
    RoomsModule,
    WayfindingModule,
    SavedModule,
    EventsModule,
    ClientLogsModule,
    GraphqlModule,
    HealthModule,
  ],
})
export class AppModule {}
