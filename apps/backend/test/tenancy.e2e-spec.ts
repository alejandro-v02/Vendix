import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

/** Los errores llevan la hora en que ocurrieron; lo demás debe ser idéntico. */
function withoutTimestamp(body: unknown): Record<string, unknown> {
  const copy = { ...(body as Record<string, unknown>) };
  delete copy.timestamp;
  return copy;
}

describe('Aislamiento por negocio (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emails = [`aisl-a-${stamp}@ejemplo.com`, `aisl-b-${stamp}@ejemplo.com`];
  let tokenA: string;
  let tokenB: string;
  let businessA: string;
  let businessB: string;
  let userB: string;
  const randomId = '99999999-9999-4999-8999-999999999999';

  const api = () => request(app.getHttpServer());
  const current = (token?: string, businessId?: string) => {
    let req = api().get('/api/businesses/current');
    if (token) req = req.set('Authorization', `Bearer ${token}`);
    if (businessId !== undefined) req = req.set('X-Business-Id', businessId);
    return req;
  };

  async function signUp(email: string): Promise<string> {
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: 'Persona de prueba' })
      .expect(201);
    const res = await api().post('/api/auth/login').send({ email, password });
    return (res.body as { accessToken: string }).accessToken;
  }

  async function createBusiness(token: string, name: string): Promise<string> {
    const res = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${token}`)
      .send({ name })
      .expect(201);
    return (res.body as { id: string }).id;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    tokenA = await signUp(emails[0]);
    tokenB = await signUp(emails[1]);
    businessA = await createBusiness(tokenA, `Aislada A ${stamp}`);
    businessB = await createBusiness(tokenB, `Aislada B ${stamp}`);
    const rows: { id: string }[] = await app
      .get(DataSource)
      .query('SELECT id FROM users WHERE email = $1', [emails[1]]);
    userB = rows[0].id;
  });

  afterAll(async () => {
    const db = app.get(DataSource);
    await db.query('DELETE FROM businesses WHERE id = ANY($1)', [
      [businessA, businessB],
    ]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('exige sesión', async () => {
    await current(undefined, businessA).expect(401);
  });

  it('exige indicar el negocio y que sea un identificador válido', async () => {
    await current(tokenA).expect(400);
    await current(tokenA, 'no-es-un-id').expect(400);
    await current(tokenA, '   ').expect(400);
  });

  it('devuelve el negocio activo con el rol de la persona', async () => {
    const res = await current(tokenA, businessA).expect(200);
    expect(res.body).toMatchObject({
      id: businessA,
      name: `Aislada A ${stamp}`,
      role: 'OWNER',
    });
  });

  it('un negocio ajeno responde igual que uno que no existe', async () => {
    const foreign = await current(tokenB, businessA).expect(404);
    const missing = await current(tokenB, randomId).expect(404);
    expect(withoutTimestamp(foreign.body)).toEqual(
      withoutTimestamp(missing.body),
    );
    // y el dueño de B sí entra al suyo
    await current(tokenB, businessB).expect(200);
  });

  it('el rol sale de la membresía de cada negocio', async () => {
    const db = app.get(DataSource);
    await db.query(
      `INSERT INTO business_memberships (user_id, business_id, role) VALUES ($1, $2, 'MANAGER')`,
      [userB, businessA],
    );
    const res = await current(tokenB, businessA).expect(200);
    expect((res.body as { role: string }).role).toBe('MANAGER');
    // en su propio negocio sigue siendo OWNER
    const own = await current(tokenB, businessB).expect(200);
    expect((own.body as { role: string }).role).toBe('OWNER');
  });

  it('al quitar la membresía se pierde el acceso al instante', async () => {
    await app
      .get(DataSource)
      .query(
        `UPDATE business_memberships SET deleted_at = now() WHERE user_id = $1 AND business_id = $2`,
        [userB, businessA],
      );
    await current(tokenB, businessA).expect(404);
  });

  it('un negocio desactivado deja de estar disponible', async () => {
    const db = app.get(DataSource);
    await db.query('UPDATE businesses SET is_active = false WHERE id = $1', [
      businessB,
    ]);
    await current(tokenB, businessB).expect(404);
    await db.query('UPDATE businesses SET is_active = true WHERE id = $1', [
      businessB,
    ]);
    await current(tokenB, businessB).expect(200);
  });

  it('CORS permite el encabezado X-Business-Id', async () => {
    const res = await api()
      .options('/api/businesses/current')
      .set('Origin', 'http://localhost:4200')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'x-business-id,authorization');
    expect(
      String(res.headers['access-control-allow-headers']).toLowerCase(),
    ).toContain('x-business-id');
  });
});
