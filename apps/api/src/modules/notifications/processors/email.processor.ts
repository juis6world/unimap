import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import {
  EMAIL_JOB_VERIFY_EMAIL,
  EMAIL_QUEUE_NAME,
} from '@modules/notifications/constants/email.constants';
import { MailerService } from '@modules/notifications/services/mailer.service';
import { renderVerifyEmail } from '@modules/notifications/templates/verify-email.template';
import type { VerifyEmailJobData } from '@modules/notifications/queues/email.queue-producer';

@Processor(EMAIL_QUEUE_NAME)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private readonly mailerService: MailerService) {
    super();
  }

  async process(job: Job<VerifyEmailJobData>): Promise<void> {
    switch (job.name) {
      case EMAIL_JOB_VERIFY_EMAIL:
        await this.handleVerifyEmail(job.data);
        return;
      default:
        this.logger.warn(`Unknown email job name: ${job.name}`);
    }
  }

  private async handleVerifyEmail(data: VerifyEmailJobData): Promise<void> {
    const rendered = renderVerifyEmail({
      verificationUrl: data.verificationUrl,
      expiresAt: new Date(data.expiresAtIso),
    });

    await this.mailerService.send({
      to: data.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
  }
}
