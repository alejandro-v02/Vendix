import { MailService } from './mail.service';
import { passwordResetEmail } from './mail.templates';

describe('MailService', () => {
  const email = passwordResetEmail('Ana Pérez', 'https://x.co/r?token=abc', 60);
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
  });

  it('sin SMTP no envía y lo dice, sin lanzar errores', async () => {
    delete process.env.SMTP_HOST;
    await expect(
      new MailService().send('ana@ejemplo.com', email),
    ).resolves.toBe(false);
  });

  it('si el servidor falla, devuelve false y no lanza', async () => {
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = '1'; // nadie escucha ahí
    await expect(
      new MailService().send('ana@ejemplo.com', email),
    ).resolves.toBe(false);
  });
});

describe('correo de restablecer contraseña', () => {
  it('lleva el enlace, el tiempo de vida y escapa el nombre en el HTML', () => {
    const e = passwordResetEmail(
      '<b>Ana</b> Pérez',
      'https://x.co/r?token=a&b=1',
      60,
    );
    expect(e.text).toContain('https://x.co/r?token=a&b=1');
    expect(e.text).toContain('60 minutos');
    expect(e.html).not.toContain('<b>');
    expect(e.html).toContain('&amp;b=1');
  });
});
