import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

type Role = 'OWNER' | 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
interface Member {
  id: string;
  userId: string;
  email: string;
  role: Role;
  isYou: boolean;
}

describe('Equipo del negocio (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emailOf = (name: string) => `eq-${name}-${stamp}@ejemplo.com`;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};
  let businessId: string;

  const api = () => request(app.getHttpServer());
  const as = (name: string) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businessId,
  });
  const members = async (as_: string) =>
    (
      await api()
        .get('/api/businesses/current/members')
        .set(as(as_))
        .expect(200)
    ).body as Member[];
  const idOf = async (name: string) =>
    (await members('owner')).find((m) => m.email === emailOf(name))!.id;

  async function signUp(name: string) {
    const email = emailOf(name);
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: `Persona ${name}` })
      .expect(201);
    const res = await api().post('/api/auth/login').send({ email, password });
    tokens[name] = (res.body as { accessToken: string }).accessToken;
    const rows: { id: string }[] = await app
      .get(DataSource)
      .query('SELECT id FROM users WHERE email = $1', [email]);
    ids[name] = rows[0].id;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    for (const name of ['owner', 'admin', 'manager', 'employee', 'newbie']) {
      await signUp(name);
    }
    const created = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .send({ name: `Equipo Prueba ${stamp}` })
      .expect(201);
    businessId = (created.body as { id: string }).id;
    await api()
      .post('/api/businesses/current/members')
      .set(as('owner'))
      .send({ email: emailOf('admin'), role: 'ADMIN' })
      .expect(201);
    await api()
      .post('/api/businesses/current/members')
      .set(as('owner'))
      .send({ email: emailOf('manager'), role: 'MANAGER' })
      .expect(201);
    await api()
      .post('/api/businesses/current/members')
      .set(as('admin'))
      .send({ email: emailOf('employee'), role: 'EMPLOYEE' })
      .expect(201);
  }, 60_000);

  afterAll(async () => {
    const db = app.get(DataSource);
    await db.query('DELETE FROM businesses WHERE id = $1', [businessId]);
    await db.query('DELETE FROM users WHERE email LIKE $1', [
      `eq-%-${stamp}@ejemplo.com`,
    ]);
    await app.close();
  });

  it('lista al equipo con el dueño primero y marca quién eres', async () => {
    const list = await members('admin');
    expect(list.map((m) => m.role)).toEqual([
      'OWNER',
      'ADMIN',
      'MANAGER',
      'EMPLOYEE',
    ]);
    expect(list.filter((m) => m.isYou).map((m) => m.email)).toEqual([
      emailOf('admin'),
    ]);
    expect(JSON.stringify(list)).not.toContain('password');
  });

  it('solo ADMIN y OWNER gestionan el equipo', async () => {
    for (const name of ['manager', 'employee']) {
      await api()
        .get('/api/businesses/current/members')
        .set(as(name))
        .expect(403);
    }
  });

  it('exige sesión y negocio', async () => {
    await api().get('/api/businesses/current/members').expect(401);
    await api()
      .get('/api/businesses/current/members')
      .set({
        Authorization: `Bearer ${tokens.newbie}`,
        'X-Business-Id': businessId,
      })
      .expect(404);
  });

  describe('agregar', () => {
    it('una cuenta que no existe recibe una invitación (202), no un miembro', async () => {
      const res = await api()
        .post('/api/businesses/current/members')
        .set(as('owner'))
        .send({ email: `nadie-${stamp}@ejemplo.com`, role: 'EMPLOYEE' })
        .expect(202);
      expect(res.body).toMatchObject({ invitation: true, role: 'EMPLOYEE' });
      expect(await members('owner')).toHaveLength(4);
    });

    it('no repite a quien ya está', async () => {
      await api()
        .post('/api/businesses/current/members')
        .set(as('owner'))
        .send({ email: emailOf('admin').toUpperCase(), role: 'MANAGER' })
        .expect(409);
    });

    it('no se puede nombrar OWNER ni un rol inventado', async () => {
      for (const role of ['OWNER', 'SUPERMAN']) {
        await api()
          .post('/api/businesses/current/members')
          .set(as('owner'))
          .send({ email: emailOf('newbie'), role })
          .expect(400);
      }
    });

    it('valida el correo', async () => {
      await api()
        .post('/api/businesses/current/members')
        .set(as('owner'))
        .send({ email: 'no-es-correo', role: 'EMPLOYEE' })
        .expect(400);
    });
  });

  describe('cambiar de rol', () => {
    it('el admin ajusta a un empleado y el cambio se ve en la lista', async () => {
      const id = await idOf('employee');
      await api()
        .patch(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .send({ role: 'MANAGER' })
        .expect(200);
      expect((await members('owner')).find((m) => m.id === id)!.role).toBe(
        'MANAGER',
      );
      await api()
        .patch(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .send({ role: 'EMPLOYEE' })
        .expect(200);
    });

    it('nadie cambia su propio rol', async () => {
      const id = await idOf('admin');
      await api()
        .patch(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .send({ role: 'EMPLOYEE' })
        .expect(403);
    });

    it('el OWNER es intocable', async () => {
      const id = await idOf('owner');
      await api()
        .patch(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .send({ role: 'EMPLOYEE' })
        .expect(403);
    });

    it('un admin no sube a nadie a su mismo nivel por encima del suyo ni toca a otro admin', async () => {
      // otro ADMIN: el admin no puede tocarlo
      await api()
        .post('/api/businesses/current/members')
        .set(as('owner'))
        .send({ email: emailOf('newbie'), role: 'ADMIN' })
        .expect(201);
      const id = await idOf('newbie');
      await api()
        .patch(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .send({ role: 'EMPLOYEE' })
        .expect(403);
      await api()
        .delete(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .expect(403);
      // el dueño sí
      await api()
        .patch(`/api/businesses/current/members/${id}`)
        .set(as('owner'))
        .send({ role: 'EMPLOYEE' })
        .expect(200);
    });

    it('un identificador que no existe o mal escrito se rechaza', async () => {
      await api()
        .patch(
          '/api/businesses/current/members/00000000-0000-4000-8000-000000000000',
        )
        .set(as('owner'))
        .send({ role: 'MANAGER' })
        .expect(404);
      await api()
        .patch('/api/businesses/current/members/abc')
        .set(as('owner'))
        .send({ role: 'MANAGER' })
        .expect(400);
    });
  });

  describe('quitar', () => {
    it('nadie se quita a sí mismo ni al dueño', async () => {
      await api()
        .delete(`/api/businesses/current/members/${await idOf('admin')}`)
        .set(as('admin'))
        .expect(403);
      await api()
        .delete(`/api/businesses/current/members/${await idOf('owner')}`)
        .set(as('admin'))
        .expect(403);
    });

    it('quitar a alguien le cierra el acceso al instante y puede volver a agregarse', async () => {
      const id = await idOf('newbie');
      await api()
        .delete(`/api/businesses/current/members/${id}`)
        .set(as('admin'))
        .expect(204);
      await api()
        .get('/api/businesses/current')
        .set({
          Authorization: `Bearer ${tokens.newbie}`,
          'X-Business-Id': businessId,
        })
        .expect(404);
      await api()
        .post('/api/businesses/current/members')
        .set(as('admin'))
        .send({ email: emailOf('newbie'), role: 'EMPLOYEE' })
        .expect(201);
    });

    it('no toca equipos de otros negocios', async () => {
      const other = await api()
        .post('/api/businesses')
        .set('Authorization', `Bearer ${tokens.newbie}`)
        .send({ name: `Otro ${stamp}` })
        .expect(201);
      const id = await idOf('manager');
      await api()
        .delete(`/api/businesses/current/members/${id}`)
        .set({
          Authorization: `Bearer ${tokens.newbie}`,
          'X-Business-Id': (other.body as { id: string }).id,
        })
        .expect(404);
      await app
        .get(DataSource)
        .query('DELETE FROM businesses WHERE id = $1', [
          (other.body as { id: string }).id,
        ]);
    });
  });
});
