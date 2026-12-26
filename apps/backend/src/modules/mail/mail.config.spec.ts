import { frontendBaseUrl, readMailSettings } from './mail.config';

describe('configuración del correo', () => {
  it('sin SMTP_HOST no hay servidor y se usa el remitente por defecto', () => {
    const settings = readMailSettings({});
    expect(settings.smtp).toBeNull();
    expect(settings.from).toContain('Vendix');
  });

  it('lee el servidor, el puerto y las credenciales', () => {
    const { smtp } = readMailSettings({
      SMTP_HOST: ' smtp.ejemplo.com ',
      SMTP_PORT: '2525',
      SMTP_USER: 'u',
      SMTP_PASSWORD: 'p',
    });
    expect(smtp).toEqual({
      host: 'smtp.ejemplo.com',
      port: 2525,
      secure: false,
      user: 'u',
      password: 'p',
    });
  });

  it('el puerto 465 usa TLS desde el inicio, salvo que se indique otra cosa', () => {
    expect(
      readMailSettings({ SMTP_HOST: 'h', SMTP_PORT: '465' }).smtp?.secure,
    ).toBe(true);
    expect(
      readMailSettings({
        SMTP_HOST: 'h',
        SMTP_PORT: '465',
        SMTP_SECURE: 'false',
      }).smtp?.secure,
    ).toBe(false);
  });

  it('el enlace base es la primera dirección del frontend sin barra final', () => {
    expect(
      frontendBaseUrl({
        FRONTEND_URL: 'https://app.vendix.co/, http://localhost:4200',
      }),
    ).toBe('https://app.vendix.co');
    expect(frontendBaseUrl({})).toBe('http://localhost:4200');
  });
});
