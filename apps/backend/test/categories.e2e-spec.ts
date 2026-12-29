import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Category {
  id: string;
  name: string;
  productCount: number;
}

describe('Categorías (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emailOf = (name: string) => `cat-${name}-${stamp}@ejemplo.com`;
  const tokens: Record<string, string> = {};
  const businesses: Record<string, string> = {};

  const api = () => request(app.getHttpServer());
  /** Cabeceras de una persona trabajando en el negocio `of` (el suyo por defecto). */
  const as = (name: string, of = name) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businesses[of],
  });

  async function signUp(name: string) {
    const email = emailOf(name);
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: `Persona ${name}` })
      .expect(201);
    const res = await api().post('/api/auth/login').send({ email, password });
    tokens[name] = (res.body as { accessToken: string }).accessToken;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    for (const name of ['owner', 'manager', 'employee', 'other']) {
      await signUp(name);
    }
    for (const name of ['owner', 'other']) {
      const res = await api()
        .post('/api/businesses')
        .set('Authorization', `Bearer ${tokens[name]}`)
        .send({ name: `Categorías ${name} ${stamp}` })
        .expect(201);
      businesses[name] = (res.body as { id: string }).id;
    }
    for (const [name, role] of [
      ['manager', 'MANAGER'],
      ['employee', 'EMPLOYEE'],
    ]) {
      await api()
        .post('/api/businesses/current/members')
        .set(as('owner'))
        .send({ email: emailOf(name), role })
        .expect(201);
      businesses[name] = businesses.owner;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  const create = (who: string, name: string, of?: string) =>
    api().post('/api/categories').set(as(who, of)).send({ name });
  const list = async (who: string, of?: string) =>
    (await api().get('/api/categories').set(as(who, of)).expect(200))
      .body as Category[];

  it('exige sesión y negocio', async () => {
    await api().get('/api/categories').expect(401);
    await api()
      .get('/api/categories')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .expect(400);
  });

  it('quien gestiona inventario crea, renombra y borra', async () => {
    const created = await create('manager', '  Bebidas   frías ').expect(201);
    const category = created.body as Category;
    // El nombre se guarda limpio: sin espacios repetidos ni en los bordes.
    expect(category).toMatchObject({ name: 'Bebidas frías', productCount: 0 });

    const renamed = await api()
      .patch(`/api/categories/${category.id}`)
      .set(as('manager'))
      .send({ name: 'Bebidas' })
      .expect(200);
    expect((renamed.body as Category).name).toBe('Bebidas');
    expect((await list('owner')).map((c) => c.name)).toEqual(['Bebidas']);

    await api()
      .delete(`/api/categories/${category.id}`)
      .set(as('manager'))
      .expect(204);
    expect(await list('owner')).toEqual([]);
  });

  it('el empleado puede ver las categorías pero no cambiarlas', async () => {
    const created = await create('owner', 'Aseo').expect(201);
    const id = (created.body as Category).id;
    expect((await list('employee')).map((c) => c.name)).toContain('Aseo');
    await create('employee', 'Licores').expect(403);
    await api()
      .patch(`/api/categories/${id}`)
      .set(as('employee'))
      .send({ name: 'Otro' })
      .expect(403);
    await api().delete(`/api/categories/${id}`).set(as('employee')).expect(403);
  });

  it('no deja repetir el nombre, ni con otras mayúsculas', async () => {
    await create('owner', 'Lácteos').expect(201);
    await create('owner', 'lácteos').expect(409);
    const other = await create('owner', 'Carnes').expect(201);
    await api()
      .patch(`/api/categories/${(other.body as Category).id}`)
      .set(as('owner'))
      .send({ name: 'LÁCTEOS' })
      .expect(409);
  });

  it('valida el nombre', async () => {
    await create('owner', '   ').expect(400);
    await create('owner', 'x'.repeat(81)).expect(400);
    await api().post('/api/categories').set(as('owner')).send({}).expect(400);
  });

  it('un nombre borrado se puede volver a usar', async () => {
    const first = await create('owner', 'Snacks').expect(201);
    await api()
      .delete(`/api/categories/${(first.body as Category).id}`)
      .set(as('owner'))
      .expect(204);
    await create('owner', 'Snacks').expect(201);
  });

  it('cada negocio ve solo sus categorías y no toca las ajenas', async () => {
    const mine = await create('owner', 'Solo mía').expect(201);
    const id = (mine.body as Category).id;
    expect((await list('other')).map((c) => c.name)).not.toContain('Solo mía');
    // El mismo nombre en otro negocio es otra categoría.
    await create('other', 'Solo mía').expect(201);
    // Con el id de otro negocio todo responde como si no existiera.
    await api()
      .patch(`/api/categories/${id}`)
      .set(as('other'))
      .send({ name: 'Robada' })
      .expect(404);
    await api().delete(`/api/categories/${id}`).set(as('other')).expect(404);
    expect((await list('owner')).map((c) => c.name)).toContain('Solo mía');
  });

  it('no deja usar el encabezado de un negocio ajeno', async () => {
    await api()
      .get('/api/categories')
      .set({
        Authorization: `Bearer ${tokens.other}`,
        'X-Business-Id': businesses.owner,
      })
      .expect(404);
  });
});
