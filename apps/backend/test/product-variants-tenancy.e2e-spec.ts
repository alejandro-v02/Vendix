import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Created {
  id: string;
}

describe('Aislamiento de variantes entre negocios (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const tokens: Record<string, string> = {};
  const businesses: Record<string, string> = {};
  const products: Record<string, string> = {};
  const variants: Record<string, string> = {};

  const api = () => request(app.getHttpServer());
  const as = (name: string) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businesses[name],
  });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    for (const name of ['ana', 'beto']) {
      const email = `variant-iso-${name}-${stamp}@ejemplo.com`;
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
        .send({ name: `Tienda variantes ${name} ${stamp}` })
        .expect(201);
      businesses[name] = (business.body as Created).id;

      const product = await api()
        .post('/api/products')
        .set(as(name))
        .send({ name: 'Gaseosa', price: 2500 })
        .expect(201);
      products[name] = (product.body as Created).id;

      const variant = await api()
        .post(`/api/products/${products[name]}/variants`)
        .set(as(name))
        .send({
          name: 'Botella 400 ml',
          sku: 'SKU-COMUN',
          barcode: `770${name === 'ana' ? '0000000001' : '0000000002'}`,
        })
        .expect(201);
      variants[name] = (variant.body as Created).id;
    }
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  it('acepta el mismo SKU en negocios distintos', () => {
    expect(products.ana).not.toBe(products.beto);
    expect(variants.ana).not.toBe(variants.beto);
  });

  it('el lookup encuentra solo la variante del negocio activo', async () => {
    for (const name of ['ana', 'beto']) {
      const response = await api()
        .get('/api/variants/lookup?code=SKU-COMUN')
        .set(as(name))
        .expect(200);
      expect(response.body).toMatchObject({
        id: variants[name],
        productId: products[name],
        productName: 'Gaseosa',
      });
    }
    await api()
      .get('/api/variants/lookup?code=7700000000002')
      .set(as('ana'))
      .expect(404);
  });

  it('no permite leer, editar ni borrar variantes de otro negocio', async () => {
    await api()
      .get(`/api/products/${products.beto}/variants`)
      .set(as('ana'))
      .expect(404);
    await api()
      .patch(`/api/products/${products.ana}/variants/${variants.beto}`)
      .set(as('ana'))
      .send({ name: 'Intrusa' })
      .expect(404);
    await api()
      .delete(`/api/products/${products.ana}/variants/${variants.beto}`)
      .set(as('ana'))
      .expect(404);
  });
});
