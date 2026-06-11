import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  EMAIL_DEFAULT_ATTEMPTS,
  EMAIL_DEFAULT_BACKOFF_MS,
  EMAIL_JOB_VERIFY_EMAIL,
  EMAIL_QUEUE_NAME,
} from '@modules/notifications/constants/email.constants';
import type {
  EmailSender,
  VerificationEmailPayload,
} from '@modules/notifications/contracts/email-sender.contract';

export interface VerifyEmailJobData {
  readonly to: string;
  readonly verificationUrl: string;
  readonly expiresAtIso: string;
}

@Injectable()
export class EmailQueueProducer implements EmailSender {
  constructor(@InjectQueue(EMAIL_QUEUE_NAME) private readonly queue: Queue) {}

  async sendVerificationEmail(payload: VerificationEmailPayload): Promise<void> {
    const data: VerifyEmailJobData = {
      to: payload.to,
      verificationUrl: payload.verificationUrl,
      expiresAtIso: payload.expiresAt.toISOString(),
    };

    await this.queue.add(EMAIL_JOB_VERIFY_EMAIL, data, {
      attempts: EMAIL_DEFAULT_ATTEMPTS,
      backoff: { type: 'exponential', delay: EMAIL_DEFAULT_BACKOFF_MS },
      removeOnComplete: { age: 60 * 60, count: 1_000 },
      removeOnFail: { age: 7 * 24 * 60 * 60 },
    });
  }
}
