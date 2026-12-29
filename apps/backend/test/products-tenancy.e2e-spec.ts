import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Created {
  id: string;
  name?: string;
}

/** Dos negocios con los mismos nombres: ninguno debe ver ni tocar lo del otro. */
describe('Aislamiento del catálogo entre negocios (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const tokens: Record<string, string> = {};
  const businesses: Record<string, string> = {};
  const productOf: Record<string, string> = {};
  const categoryOf: Record<string, string> = {};

  const api = () => request(app.getHttpServer());
  const as = (name: string, of = name) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businesses[of],
  });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    for (const name of ['ana', 'beto']) {
      const email = `iso-${name}-${stamp}@ejemplo.com`;
      await api()
        .post('/api/auth/register')
        .send({ email, password, fullName: `Persona ${name}` })
        .expect(201);
      const login = await api()
        .post('/api/auth/login')
        .send({ email, password });
      tokens[name] = (login.body as { accessToken: string }).accessToken;
      const business = await api()
        .post('/api/businesses')
        .set('Authorization', `Bearer ${tokens[name]}`)
        .send({ name: `Tienda ${name} ${stamp}` })
        .expect(201);
      businesses[name] = (business.body as Created).id;

      const category = await api()
        .post('/api/categories')
        .set(as(name))
        .send({ name: 'Bebidas' })
        .expect(201);
      categoryOf[name] = (category.body as Created).id;
      const product = await api()
        .post('/api/products')
        .set(as(name))
        .send({ name: 'Gaseosa', price: 2500, categoryId: categoryOf[name] })
        .expect(201);
      productOf[name] = (product.body as Created).id;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('el mismo nombre existe en ambos negocios sin chocar', () => {
    expect(productOf.ana).not.toBe(productOf.beto);
    expect(categoryOf.ana).not.toBe(categoryOf.beto);
  });

  it('cada listado trae solo lo propio', async () => {
    for (const name of ['ana', 'beto']) {
      const products = await api()
        .get('/api/products')
        .set(as(name))
        .expect(200);
      const items = (products.body as { items: Created[] }).items;
      expect(items.map((p) => p.id)).toEqual([productOf[name]]);
      const categories = await api()
        .get('/api/categories')
        .set(as(name))
        .expect(200);
      expect((categories.body as Created[]).map((c) => c.id)).toEqual([
        categoryOf[name],
      ]);
    }
  });

  it('con el id de un producto ajeno todo responde 404', async () => {
    const id = productOf.beto;
    await api().get(`/api/products/${id}`).set(as('ana')).expect(404);
    await api()
      .patch(`/api/products/${id}`)
      .set(as('ana'))
      .send({ price: 1 })
      .expect(404);
    await api().delete(`/api/products/${id}`).set(as('ana')).expect(404);
    // Sigue intacto para su dueño.
    const intact = await api()
      .get(`/api/products/${id}`)
      .set(as('beto'))
      .expect(200);
    expect((intact.body as { price: number }).price).toBe(2500);
  });

  it('no se puede colgar un producto de una categoría ajena', async () => {
    await api()
      .post('/api/products')
      .set(as('ana'))
      .send({ name: 'Cruzado', price: 1, categoryId: categoryOf.beto })
      .expect(400);
    await api()
      .patch(`/api/products/${productOf.ana}`)
      .set(as('ana'))
      .send({ categoryId: categoryOf.beto })
      .expect(400);
  });

  it('el encabezado de un negocio ajeno no abre el catálogo', async () => {
    await api()
      .get('/api/products')
      .set({
        Authorization: `Bearer ${tokens.ana}`,
        'X-Business-Id': businesses.beto,
      })
      .expect(404);
  });

  it('borrar una categoría no toca los productos de otro negocio', async () => {
    await api()
      .delete(`/api/categories/${categoryOf.ana}`)
      .set(as('ana'))
      .expect(204);
    const other = await api()
      .get(`/api/products/${productOf.beto}`)
      .set(as('beto'))
      .expect(200);
    expect((other.body as { categoryId: string }).categoryId).toBe(
      categoryOf.beto,
    );
  });
});
