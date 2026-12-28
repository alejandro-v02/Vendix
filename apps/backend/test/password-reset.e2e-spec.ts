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

describe('Recuperación de contraseña (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const email = `olvido-${stamp}@ejemplo.com`;
  const oldPassword = 'Clave-vieja-1';
  const newPassword = 'Clave-nueva-2';
  const sent: Sent[] = [];

  const api = () => request(app.getHttpServer());
  const login = (password: string) =>
    api().post('/api/auth/login').send({ email, password });
  const forgot = (to = email) =>
    api().post('/api/auth/forgot-password').send({ email: to });
  const db = () => app.get(DataSource);

  /** El trabajo del correo ocurre sin que la respuesta lo espere: se espera aquí a que llegue. */
  async function waitForMail(count: number): Promise<Sent> {
    for (let i = 0; i < 100 && sent.length < count; i++) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return sent[count - 1];
  }
  const tokenFrom = (mail: Sent): string =>
    decodeURIComponent(/token=([^\s&]+)/.exec(mail.text)![1]);
  /** Deja pasar el enfriamiento entre peticiones sin esperar un minuto de verdad. */
  const skipCooldown = () =>
    db().query(
      `UPDATE password_reset_tokens SET created_at = created_at - interval '5 minutes' WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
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
      // El correo de bienvenida (confirmar el correo) no es de este flujo.
      if (!mail.subject.includes('Confirma tu correo')) {
        sent.push({ to, subject: mail.subject, text: mail.text });
      }
      return Promise.resolve(true);
    });
    await api()
      .post('/api/auth/register')
      .send({ email, password: oldPassword, fullName: 'Ana Olvidadiza' })
      .expect(201);
  }, 60_000);

  afterAll(async () => {
    await db().query('DELETE FROM users WHERE email = $1', [email]);
    await app.close();
  });

  it('responde lo mismo exista o no la cuenta, y solo escribe a la real', async () => {
    const real = await forgot().expect(202);
    const ghost = await forgot(`nadie-${stamp}@ejemplo.com`).expect(202);
    expect(ghost.body).toEqual(real.body);
    await waitForMail(1);
    await new Promise((r) => setTimeout(r, 300));
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe(email);
    expect(sent[0].text).toContain('/restablecer?token=');
  });

  it('en la base solo queda la huella del enlace, nunca el token', async () => {
    const token = tokenFrom(sent[0]);
    const rows: { token_hash: string }[] = await db().query(
      `SELECT token_hash FROM password_reset_tokens`,
    );
    expect(rows.some((r) => r.token_hash === token)).toBe(false);
    expect(rows.every((r) => r.token_hash.length === 64)).toBe(true);
  });

  it('no manda otro correo si se pide de nuevo enseguida', async () => {
    await forgot().expect(202);
    await new Promise((r) => setTimeout(r, 400));
    expect(sent).toHaveLength(1);
  });

  it('valida el correo y la contraseña nueva', async () => {
    await api()
      .post('/api/auth/forgot-password')
      .send({ email: 'no-es-correo' })
      .expect(400);
    const token = tokenFrom(sent[0]);
    await api()
      .post('/api/auth/reset-password')
      .send({ token, password: 'corta' })
      .expect(400);
    await login(oldPassword).expect(200); // el enlace sigue sin gastarse
  });

  it('un token inventado se rechaza con un mensaje que explica qué hacer', async () => {
    const res = await api()
      .post('/api/auth/reset-password')
      .send({ token: 'x'.repeat(43), password: newPassword })
      .expect(400);
    expect((res.body as { message: string }).message).toContain(
      'Pide uno nuevo',
    );
  });

  it('un enlace vencido no sirve', async () => {
    const token = tokenFrom(sent[0]);
    await db().query(
      `UPDATE password_reset_tokens SET expires_at = now() - interval '1 minute' WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
      [email],
    );
    await api()
      .post('/api/auth/reset-password')
      .send({ token, password: newPassword })
      .expect(400);
    await db().query(
      `UPDATE password_reset_tokens SET expires_at = now() + interval '1 hour' WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
      [email],
    );
  });

  it('un enlace nuevo anula al anterior', async () => {
    await skipCooldown();
    await forgot().expect(202);
    const second = await waitForMail(2);
    await api()
      .post('/api/auth/reset-password')
      .send({ token: tokenFrom(sent[0]), password: newPassword })
      .expect(400);
    expect(tokenFrom(second)).not.toBe(tokenFrom(sent[0]));
  });

  it('con el enlace vigente cambia la contraseña, cierra las sesiones y se gasta', async () => {
    const session = (await login(oldPassword).expect(200)).body as {
      refreshToken: string;
    };
    const token = tokenFrom(sent[1]);

    await api()
      .post('/api/auth/reset-password')
      .send({ token, password: newPassword })
      .expect(204);

    await login(oldPassword).expect(401);
    await login(newPassword).expect(200);
    // la sesión que estaba abierta ya no se puede renovar
    await api()
      .post('/api/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(401);
    // y el enlace no sirve por segunda vez
    await api()
      .post('/api/auth/reset-password')
      .send({ token, password: 'Otra-clave-3' })
      .expect(400);

    const notice = await waitForMail(3);
    expect(notice.subject).toContain('cambió');
  });

  it('usado dos veces a la vez, solo una gana', async () => {
    await skipCooldown();
    await forgot().expect(202);
    const mail = await waitForMail(4);
    const token = tokenFrom(mail);
    const results = await Promise.all(
      ['Clave-a-1234', 'Clave-b-1234'].map((password) =>
        api().post('/api/auth/reset-password').send({ token, password }),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([204, 400]);
  });
});
