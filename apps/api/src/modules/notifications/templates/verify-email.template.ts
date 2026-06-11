export interface VerifyEmailTemplateContext {
  readonly verificationUrl: string;
  readonly expiresAt: Date;
}

export interface RenderedEmail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

const formatExpiry = (expiresAt: Date): string =>
  new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  }).format(expiresAt);

/**
 * Official transactional template (table layout + inline styles for broad
 * email-client support). The single button both confirms the address and
 * instantly signs the user in (GET /api/auth/verify issues session cookies
 * and redirects into the app).
 */
export function renderVerifyEmail(context: VerifyEmailTemplateContext): RenderedEmail {
  const subject = 'Підтвердження реєстрації в Unimap';
  const expires = formatExpiry(context.expiresAt);
  const url = context.verificationUrl;

  const text = [
    'Unimap — інтерактивна карта університету',
    '',
    'Вітаємо!',
    '',
    'Ви зареєструвалися в Unimap. Щоб підтвердити адресу електронної пошти',
    'та миттєво увійти у свій акаунт, перейдіть за посиланням:',
    '',
    url,
    '',
    `Посилання діє до ${expires} (за київським часом) і спрацьовує лише один раз.`,
    '',
    'Якщо ви не реєструвалися в Unimap — просто проігноруйте цей лист,',
    'обліковий запис не буде активовано.',
    '',
    '— Команда Unimap',
  ].join('\n');

  const html = `<!doctype html>
<html lang="uk">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0; padding:0; background-color:#eef1f6;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eef1f6; padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px; width:100%;">
            <!-- Header -->
            <tr>
              <td style="background-color:#1d4ed8; border-radius:16px 16px 0 0; padding:28px 36px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
                <span style="font-size:22px; font-weight:700; color:#ffffff; letter-spacing:0.5px;">Unimap</span>
                <span style="display:block; margin-top:4px; font-size:13px; color:#bfdbfe;">Інтерактивна карта університету</span>
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="background-color:#ffffff; padding:36px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif; color:#1f2937; line-height:1.6;">
                <h1 style="margin:0 0 16px; font-size:20px; color:#111827;">Підтвердження реєстрації</h1>
                <p style="margin:0 0 12px;">Вітаємо!</p>
                <p style="margin:0 0 24px;">
                  Ви зареєструвалися в <strong>Unimap</strong>. Натисніть кнопку нижче, щоб
                  підтвердити адресу електронної пошти та <strong>миттєво увійти</strong> у свій акаунт:
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 24px;">
                  <tr>
                    <td style="border-radius:999px; background-color:#1d4ed8;">
                      <a href="${url}"
                         style="display:inline-block; padding:14px 32px; font-size:16px; font-weight:600; color:#ffffff; text-decoration:none; border-radius:999px;">
                        Підтвердити пошту та увійти
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px; font-size:13px; color:#6b7280;">
                  Якщо кнопка не працює, скопіюйте це посилання у браузер:
                </p>
                <p style="margin:0 0 24px; font-size:13px; word-break:break-all;">
                  <a href="${url}" style="color:#1d4ed8;">${url}</a>
                </p>
                <hr style="border:none; border-top:1px solid #e5e7eb; margin:0 0 16px;" />
                <p style="margin:0; font-size:12px; color:#9ca3af;">
                  Посилання діє до <strong>${expires}</strong> (за київським часом) і спрацьовує лише один раз.<br />
                  Якщо ви не реєструвалися в Unimap — просто проігноруйте цей лист, обліковий запис не буде активовано.
                </p>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="background-color:#f8fafc; border-radius:0 0 16px 16px; padding:20px 36px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
                <p style="margin:0; font-size:12px; color:#9ca3af;">
                  © ${new Date().getFullYear()} Unimap. Цей лист надіслано автоматично — відповідати на нього не потрібно.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
