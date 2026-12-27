import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

const LIMIT_VARS = [
  'RATE_LIMIT_GENERAL',
  'RATE_LIMIT_LOGIN',
  'RATE_LIMIT_LOGIN_IP',
  'RATE_LIMIT_REGISTER',
  'RATE_LIMIT_FORGOT',
] as const;

describe('Límite de intentos (e2e)', () => {
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const saved = Object.fromEntries(LIMIT_VARS.map((v) => [v, process.env[v]]));
  const apps: INestApplication<App>[] = [];
  const created: string[] = [];

  /** Una app con sus propios contadores y los límites indicados (el resto, sin límite). */
  async function appWith(
    limits: Partial<Record<(typeof LIMIT_VARS)[number], number>>,
  ): Promise<INestApplication<App>> {
    for (const v of LIMIT_VARS) process.env[v] = String(limits[v] ?? 100000);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = moduleRef.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();
    apps.push(app);
    return app;
  }

  const login = (app: INestApplication<App>, email: string, pass: string) =>
    request(app.getHttpServer()).post('/api/auth/login').send({
      email,
      password: pass,
    });

  afterAll(async () => {
    for (const v of LIMIT_VARS) {
      if (saved[v] === undefined) delete process.env[v];
      else process.env[v] = saved[v];
    }
    if (created.length) {
      await apps[0]
        .get(DataSource)
        .query('DELETE FROM users WHERE email = ANY($1)', [created]);
    }
    for (const app of apps) await app.close();
  });

  it('bloquea los intentos repetidos de un mismo correo, con aviso y espera', async () => {
    const app = await appWith({ RATE_LIMIT_LOGIN: 3 });
    const email = `lim-${stamp}@ejemplo.com`;

    for (let i = 0; i < 3; i++)
      await login(app, email, 'mala-clave').expect(401);
    const blocked = await login(app, email, 'mala-clave').expect(429);
    expect((blocked.body as { message: string }).message).toMatch(
      /Demasiados intentos/,
    );
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);

    // aunque acierte la contraseña, mientras dure el bloqueo no entra
    await login(app, email, password).expect(429);
    // mayúsculas y espacios no sirven para esquivarlo
    await login(app, `  ${email.toUpperCase()} `, 'x').expect(429);
  });

  it('el bloqueo de un correo no afecta a los demás desde la misma IP', async () => {
    const app = await appWith({ RATE_LIMIT_LOGIN: 2 });
    const a = `lim-a-${stamp}@ejemplo.com`;
    for (let i = 0; i < 2; i++) await login(app, a, 'mala').expect(401);
    await login(app, a, 'mala').expect(429);
    await login(app, `lim-b-${stamp}@ejemplo.com`, 'mala').expect(401);
  });

  it('también limita a una IP que prueba muchos correos distintos', async () => {
    const app = await appWith({ RATE_LIMIT_LOGIN_IP: 4 });
    for (let i = 0; i < 4; i++) {
      await login(app, `barrido-${i}-${stamp}@ejemplo.com`, 'mala').expect(401);
    }
    await login(app, `barrido-9-${stamp}@ejemplo.com`, 'mala').expect(429);
  });

  it('limita las cuentas nuevas por IP', async () => {
    const app = await appWith({ RATE_LIMIT_REGISTER: 2 });
    const register = (n: number) => {
      const email = `reg-${n}-${stamp}@ejemplo.com`;
      created.push(email);
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email, password, fullName: 'Persona de límites' });
    };
    await register(1).expect(201);
    await register(2).expect(201);
    await register(3).expect(429);
    // el inicio de sesión tiene su propio contador
    await login(app, `reg-1-${stamp}@ejemplo.com`, password).expect(200);
  });

  it('limita los enlaces de restablecimiento por correo, sin avisar si la cuenta existe', async () => {
    const app = await appWith({ RATE_LIMIT_FORGOT: 2 });
    const ask = (email: string) =>
      request(app.getHttpServer())
        .post('/api/auth/forgot-password')
        .send({ email });
    const email = `olvido-${stamp}@ejemplo.com`;
    await ask(email).expect(202);
    await ask(email).expect(202);
    const blocked = await ask(` ${email.toUpperCase()} `).expect(429);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    await ask(`otro-${stamp}@ejemplo.com`).expect(202);
  });

  it('el límite general corta una avalancha, pero no la comprobación de salud', async () => {
    const app = await appWith({ RATE_LIMIT_GENERAL: 3 });
    const server = () => request(app.getHttpServer());
    for (let i = 0; i < 12; i++) await server().get('/api/health').expect(200);
    for (let i = 0; i < 3; i++)
      await server().get('/api/businesses').expect(401);
    await server().get('/api/businesses').expect(429);
  });
});
