import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { EnvService } from '@core/config/env.service';
import { EMAIL_QUEUE_NAME } from '@modules/notifications/constants/email.constants';
import { EMAIL_SENDER } from '@modules/notifications/contracts/email-sender.contract';
import { EmailProcessor } from '@modules/notifications/processors/email.processor';
import { EmailQueueProducer } from '@modules/notifications/queues/email.queue-producer';
import { MailerService } from '@modules/notifications/services/mailer.service';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [EnvService],
      useFactory: (envService: EnvService) => {
        const password = envService.get('REDIS_PASSWORD');
        return {
          connection: {
            host: envService.get('REDIS_HOST'),
            port: envService.get('REDIS_PORT'),
            ...(password ? { password } : {}),
          },
        };
      },
    }),
    BullModule.registerQueue({ name: EMAIL_QUEUE_NAME }),
  ],
  providers: [
    MailerService,
    EmailQueueProducer,
    EmailProcessor,
    { provide: EMAIL_SENDER, useExisting: EmailQueueProducer },
  ],
  exports: [EMAIL_SENDER],
})
export class NotificationsModule {}
