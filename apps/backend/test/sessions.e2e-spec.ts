import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Session {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string };
}

describe('Sesiones y renovación (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const email = `ses-${stamp}@ejemplo.com`;
  const api = () => request(app.getHttpServer());
  const db = () => app.get(DataSource);

  const login = async (): Promise<Session> =>
    (await api().post('/api/auth/login').send({ email, password }).expect(200))
      .body as Session;
  const refresh = (refreshToken: string) =>
    api().post('/api/auth/refresh').send({ refreshToken });
  const hashOf = (token: string) =>
    db()
      .query(`SELECT encode(sha256($1::bytea), 'hex') AS h`, [token])
      .then((rows: { h: string }[]) => rows[0].h);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: 'Persona de sesiones' })
      .expect(201);
  }, 30_000);

  afterAll(async () => {
    // Los tokens se borran en cascada con la cuenta.
    await db().query('DELETE FROM users WHERE email = $1', [email]);
    await app.close();
  });

  it('al iniciar sesión entrega un token de acceso y uno de renovación', async () => {
    const session = await login();
    expect(session.accessToken).toEqual(expect.any(String));
    expect(session.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(session.user.email).toBe(email);
  });

  it('en la base solo queda la huella del token, nunca el token', async () => {
    const { refreshToken } = await login();
    const rows: { token_hash: string }[] = await db().query(
      'SELECT token_hash FROM refresh_tokens WHERE token_hash = $1',
      [await hashOf(refreshToken)],
    );
    expect(rows).toHaveLength(1);
    const leaked: unknown[] = await db().query(
      'SELECT 1 FROM refresh_tokens WHERE token_hash = $1',
      [refreshToken],
    );
    expect(leaked).toHaveLength(0);
  });

  it('renueva: entrega tokens nuevos y el de acceso nuevo sirve', async () => {
    const first = await login();
    const res = await refresh(first.refreshToken).expect(200);
    const next = res.body as Session;
    expect(next.refreshToken).not.toBe(first.refreshToken);
    expect(next.user.email).toBe(email);
    await api()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${next.accessToken}`)
      .expect(200);
    // y el nuevo token de renovación se puede volver a usar
    await refresh(next.refreshToken).expect(200);
  });

  it('un token ya usado se rechaza, pero un doble clic no cierra la sesión', async () => {
    const first = await login();
    const second = (await refresh(first.refreshToken).expect(200))
      .body as Session;
    // segundo intento inmediato con el token viejo: dentro del margen de gracia
    await refresh(first.refreshToken).expect(401);
    // la sesión sigue viva con el token nuevo
    await refresh(second.refreshToken).expect(200);
  });

  it('si reaparece un token usado hace rato se asume robo y se cierra toda la sesión', async () => {
    const first = await login();
    const second = (await refresh(first.refreshToken).expect(200))
      .body as Session;
    await db().query(
      `UPDATE refresh_tokens SET revoked_at = now() - interval '1 minute' WHERE token_hash = $1`,
      [await hashOf(first.refreshToken)],
    );

    await refresh(first.refreshToken).expect(401);
    // el token nuevo, que era legítimo, también quedó revocado
    await refresh(second.refreshToken).expect(401);
  });

  it('rechaza un token vencido, uno inventado y uno mal formado', async () => {
    const session = await login();
    await db().query(
      `UPDATE refresh_tokens SET expires_at = now() - interval '1 second' WHERE token_hash = $1`,
      [await hashOf(session.refreshToken)],
    );
    await refresh(session.refreshToken).expect(401);
    await refresh('x'.repeat(43)).expect(401);
    await refresh('corto').expect(400);
    await api().post('/api/auth/refresh').send({}).expect(400);
  });

  it('cerrar sesión revoca ese dispositivo y deja los demás', async () => {
    const phone = await login();
    const laptop = await login();

    await api()
      .post('/api/auth/logout')
      .send({ refreshToken: phone.refreshToken })
      .expect(204);
    await refresh(phone.refreshToken).expect(401);
    await refresh(laptop.refreshToken).expect(200);
  });

  it('cerrar sesión es idempotente y no revela si el token existía', async () => {
    const session = await login();
    for (const token of [
      session.refreshToken,
      session.refreshToken,
      'y'.repeat(43),
    ]) {
      await api()
        .post('/api/auth/logout')
        .send({ refreshToken: token })
        .expect(204);
    }
  });

  it('cerrar todas las sesiones exige estar autenticado y las revoca todas', async () => {
    await api().post('/api/auth/logout-all').expect(401);

    const a = await login();
    const b = await login();
    await api()
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .expect(204);
    await refresh(a.refreshToken).expect(401);
    await refresh(b.refreshToken).expect(401);
    // iniciar sesión de nuevo funciona
    await refresh((await login()).refreshToken).expect(200);
  });

  it('si la cuenta se borra, la renovación falla y no deja sesiones', async () => {
    const session = await login();
    await db().query('UPDATE users SET deleted_at = now() WHERE email = $1', [
      email,
    ]);
    await refresh(session.refreshToken).expect(401);
    await db().query('UPDATE users SET deleted_at = NULL WHERE email = $1', [
      email,
    ]);
    // ya quedó revocada: no revive al restaurar la cuenta
    await refresh(session.refreshToken).expect(401);
  });
});
