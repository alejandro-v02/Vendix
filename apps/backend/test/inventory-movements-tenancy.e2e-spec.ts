import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { InventoryMovementType } from './../src/modules/inventory/inventory-movement.entity';

interface Product {
  id: string;
  variants: { id: string }[];
}

interface MovementPage {
  items: { variantId: string }[];
  total: number;
}

interface StockPage {
  items: {
    variantId: string;
    productName: string;
    stock: number;
  }[];
}

describe('Aislamiento de movimientos entre negocios (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const tokens: Record<string, string> = {};
  const businesses: Record<string, string> = {};
  const products: Record<string, Product> = {};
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
      const email = `movement-iso-${name}-${stamp}@ejemplo.com`;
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
        .send({ name: `Movimientos aislados ${name} ${stamp}` })
        .expect(201);
      businesses[name] = (business.body as { id: string }).id;
      const created = await api()
        .post('/api/products')
        .set(as(name))
        .send({ name: 'Producto del negocio', price: 1000, initialStock: 2 })
        .expect(201);
      products[name] = created.body as Product;
    }
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  it('no expone movimientos, existencias ni productos de otros negocios', async () => {
    const anaVariant = products.ana.variants[0].id;
    const betoVariant = products.beto.variants[0].id;
    await api()
      .post('/api/inventory/movements')
      .set(as('ana'))
      .send({
        variantId: betoVariant,
        type: InventoryMovementType.SALE,
        quantity: -1,
      })
      .expect(404);
    const anaHistory = await api()
      .get('/api/inventory/movements')
      .set(as('ana'))
      .expect(200);
    const betoHistory = await api()
      .get('/api/inventory/movements')
      .set(as('beto'))
      .expect(200);
    const anaMovements = anaHistory.body as MovementPage;
    const betoMovements = betoHistory.body as MovementPage;
    expect(anaMovements.items).toHaveLength(1);
    expect(betoMovements.items).toHaveLength(1);
    expect(anaMovements.items[0].variantId).toBe(anaVariant);
    expect(betoMovements.items[0].variantId).toBe(betoVariant);

    const anaStock = await api()
      .get('/api/inventory/stock')
      .set(as('ana'))
      .expect(200);
    const stockPage = anaStock.body as StockPage;
    expect(stockPage.items).toHaveLength(1);
    expect(stockPage.items[0]).toMatchObject({
      variantId: anaVariant,
      productName: 'Producto del negocio',
      stock: 2,
    });
  });

  it('ignora un filtro de variante ajena sin filtrar datos de otro negocio', async () => {
    const foreignHistory = await api()
      .get(`/api/inventory/movements?variantId=${products.beto.variants[0].id}`)
      .set(as('ana'))
      .expect(200);
    expect(foreignHistory.body as MovementPage).toMatchObject({
      items: [],
      total: 0,
    });
  });
});
