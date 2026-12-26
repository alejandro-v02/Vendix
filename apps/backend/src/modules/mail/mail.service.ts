import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { Email } from './mail.templates';
import { MailSettings, readMailSettings } from './mail.config';

/**
 * Envía correos. Con `SMTP_HOST` configurado usa ese servidor; sin él solo deja constancia en el
 * log (y, fuera de producción, el texto del correo para poder abrir los enlaces en desarrollo).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly settings: MailSettings = readMailSettings(process.env);
  private readonly transport: Transporter | null;

  constructor() {
    const { smtp } = this.settings;
    this.transport = smtp
      ? createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.secure,
          auth: smtp.user
            ? { user: smtp.user, pass: smtp.password }
            : undefined,
        })
      : null;
    if (!this.transport && process.env.NODE_ENV === 'production') {
      this.logger.warn(
        'SMTP_HOST no está configurado: los correos NO se están enviando',
      );
    }
  }

  /**
   * Intenta enviar el correo. Nunca lanza: una caída del servidor de correo no debe romper la
   * acción de la persona ni revelar si la cuenta existe; el fallo queda en el log.
   */
  async send(to: string, email: Email): Promise<boolean> {
    try {
      if (!this.transport) {
        this.logger.log(
          `Correo sin enviar (sin SMTP) para ${to}: ${email.subject}`,
        );
        if (process.env.NODE_ENV !== 'production') {
          this.logger.log(`\n${email.text}`);
        }
        return false;
      }
      await this.transport.sendMail({
        from: this.settings.from,
        to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      });
      return true;
    } catch (error) {
      this.logger.error(
        `No se pudo enviar el correo a ${to}: ${error instanceof Error ? error.message : 'error desconocido'}`,
      );
      return false;
    }
  }
}
