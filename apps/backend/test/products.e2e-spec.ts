import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Product {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  price: number;
  cost?: number;
  isActive: boolean;
}
interface Page {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

describe('Productos (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emailOf = (name: string) => `prod-${name}-${stamp}@ejemplo.com`;
  const tokens: Record<string, string> = {};
  let businessId: string;

  const api = () => request(app.getHttpServer());
  const as = (name: string) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businessId,
  });
  const create = (who: string, body: object) =>
    api().post('/api/products').set(as(who)).send(body);
  const page = async (who: string, query = '') =>
    (await api().get(`/api/products${query}`).set(as(who)).expect(200))
      .body as Page;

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
    for (const name of ['owner', 'manager', 'employee']) await signUp(name);
    const res = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .send({ name: `Productos ${stamp}` })
      .expect(201);
    businessId = (res.body as { id: string }).id;
    for (const [name, role] of [
      ['manager', 'MANAGER'],
      ['employee', 'EMPLOYEE'],
    ]) {
      await api()
        .post('/api/businesses/current/members')
        .set(as('owner'))
        .send({ email: emailOf(name), role })
        .expect(201);
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('exige sesión y negocio', async () => {
    await api().get('/api/products').expect(401);
    await api()
      .get('/api/products')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .expect(400);
  });

  it('crea, lee, edita y borra un producto', async () => {
    const created = await create('manager', {
      name: '  Gaseosa  400 ml ',
      description: 'Botella',
      price: 2500,
      cost: 1800.5,
    }).expect(201);
    const product = created.body as Product;
    expect(product).toMatchObject({
      name: 'Gaseosa 400 ml',
      description: 'Botella',
      price: 2500,
      cost: 1800.5,
      isActive: true,
      categoryId: null,
    });

    const read = await api()
      .get(`/api/products/${product.id}`)
      .set(as('employee'))
      .expect(200);
    expect((read.body as Product).price).toBe(2500);

    const edited = await api()
      .patch(`/api/products/${product.id}`)
      .set(as('manager'))
      .send({ price: 2700, isActive: false, description: '' })
      .expect(200);
    expect(edited.body).toMatchObject({
      name: 'Gaseosa 400 ml',
      price: 2700,
      isActive: false,
      description: null,
    });

    await api()
      .delete(`/api/products/${product.id}`)
      .set(as('manager'))
      .expect(204);
    await api()
      .get(`/api/products/${product.id}`)
      .set(as('manager'))
      .expect(404);
  });

  it('el empleado ve productos pero no los cambia, y no ve el costo', async () => {
    const created = await create('owner', {
      name: 'Arroz 500 g',
      price: 3200,
      cost: 2400,
    }).expect(201);
    const id = (created.body as Product).id;

    const seen = (await page('employee')).items.find((p) => p.id === id)!;
    expect(seen.price).toBe(3200);
    expect('cost' in seen).toBe(false);
    const single = await api()
      .get(`/api/products/${id}`)
      .set(as('employee'))
      .expect(200);
    expect('cost' in (single.body as object)).toBe(false);

    await create('employee', { name: 'Intruso', price: 1 }).expect(403);
    await api()
      .patch(`/api/products/${id}`)
      .set(as('employee'))
      .send({ price: 1 })
      .expect(403);
    await api().delete(`/api/products/${id}`).set(as('employee')).expect(403);
  });

  it('valida los datos', async () => {
    const bad = [
      {},
      { name: '', price: 1 },
      { name: 'x'.repeat(151), price: 1 },
      { name: 'Sin precio' },
      { name: 'Negativo', price: -1 },
      { name: 'Decimales', price: 1.234 },
      { name: 'Texto', price: 'mucho' },
      { name: 'Enorme', price: 1e15 },
      { name: 'Costo malo', price: 1, cost: -5 },
      { name: 'Categoría mala', price: 1, categoryId: 'no-es-uuid' },
      { name: 'Campo extra', price: 1, businessId: 'otro' },
    ];
    for (const body of bad) await create('owner', body).expect(400);
  });

  it('solo acepta categorías del propio negocio', async () => {
    const category = await api()
      .post('/api/categories')
      .set(as('owner'))
      .send({ name: 'Granos' })
      .expect(201);
    const categoryId = (category.body as { id: string }).id;
    const created = await create('owner', {
      name: 'Frijol',
      price: 5000,
      categoryId,
    }).expect(201);
    expect((created.body as Product).categoryId).toBe(categoryId);

    await create('owner', {
      name: 'Huérfano',
      price: 1,
      categoryId: '00000000-0000-4000-8000-000000000000',
    }).expect(400);

    // Al borrar la categoría, el producto sigue y queda sin categoría.
    await api()
      .delete(`/api/categories/${categoryId}`)
      .set(as('owner'))
      .expect(204);
    const after = await api()
      .get(`/api/products/${(created.body as Product).id}`)
      .set(as('owner'))
      .expect(200);
    expect((after.body as Product).categoryId).toBeNull();
  });

  it('pagina, busca y filtra en el servidor', async () => {
    for (let i = 1; i <= 14; i++) {
      await create('owner', {
        name: `Lote ${String(i).padStart(2, '0')}`,
        price: i * 100,
        isActive: i % 2 === 1,
      }).expect(201);
    }
    const first = await page('owner', '?search=lote&limit=5');
    expect(first).toMatchObject({ total: 14, page: 1, limit: 5, pages: 3 });
    expect(first.items.map((p) => p.name)).toEqual([
      'Lote 01',
      'Lote 02',
      'Lote 03',
      'Lote 04',
      'Lote 05',
    ]);
    const last = await page('owner', '?search=lote&limit=5&page=3');
    expect(last.items.map((p) => p.name)).toEqual([
      'Lote 11',
      'Lote 12',
      'Lote 13',
      'Lote 14',
    ]);
    const inactive = await page('owner', '?search=lote&active=false&limit=50');
    expect(inactive.total).toBe(7);
    expect(inactive.items.every((p) => !p.isActive)).toBe(true);
    // Los comodines de la búsqueda son texto, no patrones.
    expect((await page('owner', '?search=%25')).total).toBe(0);
  });

  it('valida los parámetros del listado', async () => {
    for (const query of [
      '?page=0',
      '?limit=0',
      '?limit=51',
      '?page=abc',
      '?categoryId=x',
      '?active=quizas',
      '?otro=1',
    ]) {
      await api().get(`/api/products${query}`).set(as('owner')).expect(400);
    }
  });

  it('un id mal formado es 400 y uno inexistente es 404', async () => {
    await api().get('/api/products/abc').set(as('owner')).expect(400);
    await api()
      .get('/api/products/00000000-0000-4000-8000-000000000000')
      .set(as('owner'))
      .expect(404);
  });
});
