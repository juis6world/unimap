import { Module } from '@nestjs/common';
import { AdminEventsController } from '@modules/events/controllers/admin-events.controller';
import { EventsController } from '@modules/events/controllers/events.controller';
import { EventsRepository } from '@modules/events/repositories/events.repository';
import { EventsService } from '@modules/events/services/events.service';

@Module({
  controllers: [EventsController, AdminEventsController],
  providers: [EventsRepository, EventsService],
  exports: [EventsService],
})
export class EventsModule {}
