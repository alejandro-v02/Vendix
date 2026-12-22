import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

describe('Negocios (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emails = [`neg-a-${stamp}@ejemplo.com`, `neg-b-${stamp}@ejemplo.com`];
  const name = `Tienda Prueba ${stamp}`;
  const baseSlug = `tienda-prueba-${stamp}`;
  let tokenA: string;
  let tokenB: string;

  const api = () => request(app.getHttpServer());
  const create = (token: string | undefined, body: object) => {
    const req = api().post('/api/businesses');
    return (token ? req.set('Authorization', `Bearer ${token}`) : req).send(
      body,
    );
  };

  async function signUp(email: string): Promise<string> {
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: 'Persona de prueba' })
      .expect(201);
    const res = await api().post('/api/auth/login').send({ email, password });
    return (res.body as { accessToken: string }).accessToken;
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
  });

  afterAll(async () => {
    const db = app.get(DataSource);
    // Los negocios de prueba; sus membresías se borran en cascada.
    await db.query('DELETE FROM businesses WHERE slug LIKE $1', [
      `${baseSlug}%`,
    ]);
    await db.query('DELETE FROM businesses WHERE slug = $1', [`dir-${stamp}`]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('exige sesión para crear y para listar', async () => {
    await create(undefined, { name }).expect(401);
    await api().get('/api/businesses').expect(401);
  });

  it('crea el negocio y deja a quien lo crea como OWNER', async () => {
    const res = await create(tokenA, { name }).expect(201);
    expect(res.body).toEqual({
      id: expect.any(String) as string,
      name,
      slug: baseSlug,
      currency: 'COP',
      timezone: 'America/Bogota',
      role: 'OWNER',
    });

    const rows: { role: string }[] = await app.get(DataSource).query(
      `SELECT m.role FROM business_memberships m
           JOIN businesses b ON b.id = m.business_id
           JOIN users u ON u.id = m.user_id
          WHERE b.slug = $1 AND u.email = $2`,
      [baseSlug, emails[0]],
    );
    expect(rows).toEqual([{ role: 'OWNER' }]);
  });

  it('si la dirección generada está tomada, agrega un número', async () => {
    const res = await create(tokenB, { name }).expect(201);
    expect((res.body as { slug: string }).slug).toBe(`${baseSlug}-2`);
  });

  it('con una dirección propia ocupada responde 409', async () => {
    await create(tokenB, { name: 'Otra', slug: baseSlug }).expect(409);
  });

  it('acepta dirección, moneda y zona horaria propias', async () => {
    const res = await create(tokenA, {
      name: 'Con datos',
      slug: ` DIR-${stamp} `,
      currency: 'usd',
      timezone: 'America/Mexico_City',
    }).expect(201);
    expect(res.body).toMatchObject({
      slug: `dir-${stamp}`,
      currency: 'USD',
      timezone: 'America/Mexico_City',
    });
  });

  it('valida los datos', async () => {
    await create(tokenA, { name: 'A' }).expect(400);
    await create(tokenA, { name: 'Bien', slug: 'Mala Dirección' }).expect(400);
    await create(tokenA, { name: 'Bien', currency: 'PESOS' }).expect(400);
    await create(tokenA, { name: 'Bien', timezone: 'Mi/Pueblo' }).expect(400);
    await create(tokenA, { name: '¡¡¡' }).expect(400);
  });

  it('cada persona solo ve sus negocios', async () => {
    const mine = await api()
      .get('/api/businesses')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    const slugsA = (mine.body as { slug: string }[]).map((b) => b.slug).sort();
    expect(slugsA).toEqual([baseSlug, `dir-${stamp}`].sort());

    const other = await api()
      .get('/api/businesses')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect((other.body as { slug: string }[]).map((b) => b.slug)).toEqual([
      `${baseSlug}-2`,
    ]);
  });
});
