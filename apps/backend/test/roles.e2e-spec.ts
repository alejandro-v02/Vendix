import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

type Role = 'OWNER' | 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
const ROLES: Role[] = ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'];

describe('Roles y permisos (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emailOf = (role: Role) =>
    `rol-${role.toLowerCase()}-${stamp}@ejemplo.com`;
  const tokens = {} as Record<Role, string>;
  const businessName = `Rol Prueba ${stamp}`;
  let businessId: string;

  const api = () => request(app.getHttpServer());
  const as = (role: Role) => ({
    Authorization: `Bearer ${tokens[role]}`,
    'X-Business-Id': businessId,
  });

  async function signUp(email: string): Promise<{ token: string; id: string }> {
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: 'Persona de prueba' })
      .expect(201);
    const res = await api().post('/api/auth/login').send({ email, password });
    const db = app.get(DataSource);
    const rows: { id: string }[] = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email],
    );
    return {
      token: (res.body as { accessToken: string }).accessToken,
      id: rows[0].id,
    };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const owner = await signUp(emailOf('OWNER'));
    tokens.OWNER = owner.token;
    const created = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: businessName })
      .expect(201);
    businessId = (created.body as { id: string }).id;

    // Las demás personas entran al negocio con el rol que toque (aún no hay invitaciones).
    for (const role of ROLES.filter((r) => r !== 'OWNER')) {
      const person = await signUp(emailOf(role));
      tokens[role] = person.token;
      await app
        .get(DataSource)
        .query(
          'INSERT INTO business_memberships (user_id, business_id, role) VALUES ($1, $2, $3)',
          [person.id, businessId, role],
        );
    }
  }, 60_000);

  afterAll(async () => {
    const db = app.get(DataSource);
    // El negocio de prueba y el que la última prueba vuelve a crear con la misma dirección.
    await db.query('DELETE FROM businesses WHERE id = $1 OR slug LIKE $2', [
      businessId,
      `rol-prueba-${stamp}%`,
    ]);
    await db.query('DELETE FROM users WHERE email = ANY($1)', [
      ROLES.map(emailOf),
    ]);
    await app.close();
  });

  it('cada rol recibe su propia lista de permisos', async () => {
    const permissionsOf = async (role: Role) => {
      const res = await api()
        .get('/api/businesses/current')
        .set(as(role))
        .expect(200);
      expect(res.body).toMatchObject({ role });
      return (res.body as { permissions: string[] }).permissions;
    };

    const employee = await permissionsOf('EMPLOYEE');
    expect(employee).toContain('sales.charge');
    expect(employee).not.toContain('sales.void');
    expect(employee).not.toContain('reports.view');

    const manager = await permissionsOf('MANAGER');
    expect(manager).toContain('sales.void');
    expect(manager).not.toContain('business.settings');

    const admin = await permissionsOf('ADMIN');
    expect(admin).toContain('team.manage');
    expect(admin).not.toContain('business.delete');

    expect(await permissionsOf('OWNER')).toContain('business.delete');
  });

  it('solo OWNER y ADMIN cambian la configuración del negocio', async () => {
    for (const role of ['MANAGER', 'EMPLOYEE'] as Role[]) {
      await api()
        .patch('/api/businesses/current')
        .set(as(role))
        .send({ name: 'Intruso' })
        .expect(403);
    }
    const res = await api()
      .patch('/api/businesses/current')
      .set(as('ADMIN'))
      .send({ name: `${businessName} editado`, currency: 'usd' })
      .expect(200);
    expect(res.body).toMatchObject({
      name: `${businessName} editado`,
      currency: 'USD',
      role: 'ADMIN',
    });
    // el dueño lo deja como estaba
    await api()
      .patch('/api/businesses/current')
      .set(as('OWNER'))
      .send({ name: businessName, currency: 'COP' })
      .expect(200);
  });

  it('valida lo que se cambia', async () => {
    const patch = (body: object) =>
      api().patch('/api/businesses/current').set(as('OWNER')).send(body);
    await patch({}).expect(400);
    await patch({ timezone: 'Mi/Pueblo' }).expect(400);
    await patch({ currency: 'PESOS' }).expect(400);
    await patch({ name: 'A' }).expect(400);
    // la dirección de la tienda no se cambia
    await patch({ slug: 'otra-direccion' }).expect(400);
  });

  it('un permiso negado no depende de qué tan bien escrita esté la petición', async () => {
    // El empleado recibe 403 antes de que se valide el cuerpo.
    await api()
      .patch('/api/businesses/current')
      .set(as('EMPLOYEE'))
      .send({ slug: 'x' })
      .expect(403);
  });

  it('solo el dueño puede eliminar el negocio', async () => {
    for (const role of ['ADMIN', 'MANAGER', 'EMPLOYEE'] as Role[]) {
      await api()
        .delete('/api/businesses/current')
        .set(as(role))
        .send({ confirmName: businessName })
        .expect(403);
    }
    await api().get('/api/businesses/current').set(as('OWNER')).expect(200);
  });

  it('eliminar pide el nombre exacto', async () => {
    const del = (body: object) =>
      api().delete('/api/businesses/current').set(as('OWNER')).send(body);
    await del({}).expect(400);
    await del({ confirmName: 'Otro nombre' }).expect(400);
    await api().get('/api/businesses/current').set(as('OWNER')).expect(200);
  });

  it('al eliminarlo nadie vuelve a entrar y su dirección queda libre', async () => {
    await api()
      .delete('/api/businesses/current')
      .set(as('OWNER'))
      .send({ confirmName: `  ${businessName}  ` })
      .expect(204);

    for (const role of ROLES) {
      await api().get('/api/businesses/current').set(as(role)).expect(404);
    }
    const mine = await api()
      .get('/api/businesses')
      .set('Authorization', `Bearer ${tokens.OWNER}`)
      .expect(200);
    expect(mine.body).toEqual([]);

    // la misma dirección se puede volver a usar
    const again = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${tokens.OWNER}`)
      .send({ name: businessName })
      .expect(201);
    expect((again.body as { slug: string }).slug).toBe(
      businessName.toLowerCase().replace(/\s+/g, '-'),
    );
  });
});
