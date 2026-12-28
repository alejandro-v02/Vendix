import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { MailService } from './../src/modules/mail/mail.service';

interface Sent {
  to: string;
  subject: string;
  text: string;
}

describe('Confirmación del correo (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const email = `verif-${stamp}@ejemplo.com`;
  const password = 'Clave-segura-1';
  const sent: Sent[] = [];

  const api = () => request(app.getHttpServer());
  const db = () => app.get(DataSource);
  const login = () => api().post('/api/auth/login').send({ email, password });

  async function waitForMail(count: number): Promise<Sent> {
    for (let i = 0; i < 100 && sent.length < count; i++) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return sent[count - 1];
  }
  const tokenFrom = (mail: Sent): string =>
    decodeURIComponent(/token=([^\s&]+)/.exec(mail.text)![1]);
  const skipCooldown = () =>
    db().query(
      `UPDATE email_verification_tokens SET created_at = created_at - interval '5 minutes' WHERE email = $1`,
      [email],
    );

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    jest.spyOn(app.get(MailService), 'send').mockImplementation((to, mail) => {
      sent.push({ to, subject: mail.subject, text: mail.text });
      return Promise.resolve(true);
    });
  }, 60_000);

  afterAll(async () => {
    await db().query('DELETE FROM users WHERE email = $1', [email]);
    await app.close();
  });

  it('al registrarse llega un enlace y la cuenta nace sin verificar', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: 'Vera Verifica' })
      .expect(201);
    expect(res.body).toMatchObject({ email, emailVerified: false });
    const mail = await waitForMail(1);
    expect(mail.to).toBe(email);
    expect(mail.text).toContain('/verificar?token=');
  });

  it('puede iniciar sesión sin verificar, y la sesión dice que falta', async () => {
    const res = await login().expect(200);
    expect(
      (res.body as { user: { emailVerified: boolean } }).user.emailVerified,
    ).toBe(false);
  });

  it('en la base solo queda la huella del enlace', async () => {
    const token = tokenFrom(sent[0]);
    const rows: { token_hash: string }[] = await db().query(
      'SELECT token_hash FROM email_verification_tokens',
    );
    expect(rows.some((r) => r.token_hash === token)).toBe(false);
  });

  it('un token inventado se rechaza', async () => {
    const res = await api()
      .post('/api/auth/verify-email')
      .send({ token: 'x'.repeat(43) })
      .expect(400);
    expect((res.body as { message: string }).message).toContain('enlace');
    await api()
      .post('/api/auth/verify-email')
      .send({ token: 'corto' })
      .expect(400);
  });

  it('reenviar exige sesión y respeta el minuto de espera', async () => {
    await api().post('/api/auth/resend-verification').expect(401);
    const session = (await login().expect(200)).body as { accessToken: string };
    const again = await api()
      .post('/api/auth/resend-verification')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(202);
    expect(again.body).toEqual({ sent: false }); // se envió hace segundos
    expect(sent).toHaveLength(1);
  });

  it('un enlace nuevo anula al anterior', async () => {
    await skipCooldown();
    const session = (await login().expect(200)).body as { accessToken: string };
    const res = await api()
      .post('/api/auth/resend-verification')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(202);
    expect(res.body).toEqual({ sent: true });
    const second = await waitForMail(2);
    await api()
      .post('/api/auth/verify-email')
      .send({ token: tokenFrom(sent[0]) })
      .expect(400);
    expect(tokenFrom(second)).not.toBe(tokenFrom(sent[0]));
  });

  it('un enlace vencido no sirve', async () => {
    await db().query(
      `UPDATE email_verification_tokens SET expires_at = now() - interval '1 minute' WHERE email = $1 AND used_at IS NULL`,
      [email],
    );
    await api()
      .post('/api/auth/verify-email')
      .send({ token: tokenFrom(sent[1]) })
      .expect(400);
    await db().query(
      `UPDATE email_verification_tokens SET expires_at = now() + interval '1 hour' WHERE email = $1 AND used_at IS NULL`,
      [email],
    );
  });

  it('con el enlace vigente la cuenta queda verificada y el enlace se gasta', async () => {
    const token = tokenFrom(sent[1]);
    await api().post('/api/auth/verify-email').send({ token }).expect(204);
    const me = (await login().expect(200)).body as {
      accessToken: string;
      user: { emailVerified: boolean };
    };
    expect(me.user.emailVerified).toBe(true);
    await api().post('/api/auth/verify-email').send({ token }).expect(400);
    const profile = await api()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${me.accessToken}`)
      .expect(200);
    expect(profile.body).toMatchObject({ emailVerified: true });
  });

  it('ya verificada, reenviar no manda nada', async () => {
    await skipCooldown();
    const session = (await login().expect(200)).body as { accessToken: string };
    const res = await api()
      .post('/api/auth/resend-verification')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(202);
    expect(res.body).toEqual({ sent: false });
    expect(sent).toHaveLength(2);
  });

  it('si el correo de la cuenta cambió, el enlace viejo no sirve', async () => {
    const other = `verif-b-${stamp}@ejemplo.com`;
    await api()
      .post('/api/auth/register')
      .send({ email: other, password, fullName: 'Otra Persona' })
      .expect(201);
    const mail = await waitForMail(3);
    await db().query('UPDATE users SET email = $1 WHERE email = $2', [
      `cambiado-${stamp}@ejemplo.com`,
      other,
    ]);
    await api()
      .post('/api/auth/verify-email')
      .send({ token: tokenFrom(mail) })
      .expect(400);
    await db().query('DELETE FROM users WHERE email = $1', [
      `cambiado-${stamp}@ejemplo.com`,
    ]);
  });
});
