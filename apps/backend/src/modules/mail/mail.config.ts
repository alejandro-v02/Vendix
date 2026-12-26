export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  password?: string;
}

export interface MailSettings {
  /** Quién envía; aparece en el correo. */
  from: string;
  /** Sin servidor SMTP configurado los correos solo se registran en el log. */
  smtp: SmtpSettings | null;
}

/** Lee la configuración de correo del entorno (ver `.env.example`). */
export function readMailSettings(env: NodeJS.ProcessEnv): MailSettings {
  const host = env.SMTP_HOST?.trim();
  const port = Number(env.SMTP_PORT) || 587;
  return {
    from: env.MAIL_FROM?.trim() || 'Vendix <no-responder@vendix.local>',
    smtp: host
      ? {
          host,
          port,
          // El puerto 465 usa TLS desde el inicio; el 587 lo negocia después (STARTTLS).
          secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
          user: env.SMTP_USER?.trim() || undefined,
          password: env.SMTP_PASSWORD || undefined,
        }
      : null,
  };
}

/** La primera dirección de `FRONTEND_URL` (puede haber varias separadas por comas), sin barra final. */
export function frontendBaseUrl(env: NodeJS.ProcessEnv): string {
  const first = (env.FRONTEND_URL ?? 'http://localhost:4200')
    .split(',')[0]
    .trim();
  return first.replace(/\/+$/, '');
}
