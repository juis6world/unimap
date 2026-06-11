import { Module } from '@nestjs/common';
import { ClientLogsController } from '@modules/client-logs/controllers/client-logs.controller';

@Module({
  controllers: [ClientLogsController],
})
export class ClientLogsModule {}
