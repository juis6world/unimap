export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

export interface VerificationEmailPayload {
  readonly to: string;
  readonly verificationUrl: string;
  readonly expiresAt: Date;
}

export interface EmailSender {
  sendVerificationEmail(payload: VerificationEmailPayload): Promise<void>;
}
