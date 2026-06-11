import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { EnvService } from '@core/config/env.service';

export interface SendMailInput {
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

@Injectable()
export class MailerService implements OnApplicationShutdown {
  private readonly logger = new Logger(MailerService.name);
  private readonly transporter: Transporter;

  constructor(private readonly envService: EnvService) {
    const user = this.envService.get('SMTP_USER');
    const pass = this.envService.get('SMTP_PASSWORD');
    const auth = user && pass ? { user, pass } : undefined;
    const port = this.envService.get('SMTP_PORT');

    this.transporter = nodemailer.createTransport({
      host: this.envService.get('SMTP_HOST'),
      port,
      // Port 465 = implicit TLS (Gmail SSL); 587/25 negotiate STARTTLS
      // automatically when the server offers it (Gmail does).
      secure: port === 465,
      auth,
    });
  }

  async send(input: SendMailInput): Promise<void> {
    await this.transporter.sendMail({
      from: this.envService.get('SMTP_FROM'),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    this.logger.log(`Sent email "${input.subject}" to ${input.to}`);
  }

  onApplicationShutdown(): void {
    this.transporter.close();
  }
}
