import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  // Correo único por ejecución: la prueba usa la base de desarrollo y limpia al final.
  const email = `e2e-${Date.now()}@ejemplo.com`;
  const password = 'Clave-segura-1';

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/auth/${path}`).send(body);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app
      .get(DataSource)
      .query('DELETE FROM users WHERE email = $1', [email]);
    await app.close();
  });

  it('registra una cuenta sin devolver la contraseña', async () => {
    const res = await post('register', {
      email: `  ${email.toUpperCase()} `,
      password,
      fullName: 'Ana Gómez',
    }).expect(201);

    expect(res.body).toEqual({
      id: expect.any(String) as string,
      email,
      fullName: 'Ana Gómez',
      emailVerified: false,
    });
  });

  it('no permite dos cuentas con el mismo correo', async () => {
    await post('register', { email, password, fullName: 'Otra' }).expect(409);
  });

  it('rechaza datos inválidos y campos de más', async () => {
    await post('register', {
      email: 'no-es-correo',
      password: '123',
      fullName: 'A',
    }).expect(400);
    await post('register', {
      email: `otro-${email}`,
      password,
      fullName: 'Intruso',
      isPlatformAdmin: true,
    }).expect(400);
  });

  it('inicia sesión y con el token consulta su cuenta', async () => {
    const login = await post('login', { email, password }).expect(200);
    const { accessToken } = login.body as { accessToken: string };

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(me.body).toMatchObject({ email });
    expect(me.body).not.toHaveProperty('passwordHash');
  });

  it('rechaza una contraseña incorrecta y un token falso', async () => {
    await post('login', { email, password: 'otra-clave' }).expect(401);
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer falso')
      .expect(401);
  });
});
