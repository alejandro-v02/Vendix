import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { InventoryMovementType } from './../src/modules/inventory/inventory-movement.entity';

interface Variant {
  id: string;
  stock: number;
}

interface Product {
  id: string;
  stock: number;
  variants: Variant[];
}

interface Movement {
  variantId: string;
  type: InventoryMovementType;
  quantity: number;
  stock: number;
  reason: string | null;
  createdBy: string;
  createdByName: string | null;
  unitCost?: number;
}

interface MovementPage {
  items: Movement[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

interface StockPage {
  items: { variantId: string; stock: number }[];
  total: number;
}

describe('Movimientos y stock (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emailOf = (name: string) => `movement-${name}-${stamp}@ejemplo.com`;
  const tokens: Record<string, string> = {};
  let businessId: string;
  let productId: string;
  let variantId: string;

  const api = () => request(app.getHttpServer());
  const as = (name: string) => ({
    Authorization: `Bearer ${tokens[name]}`,
    'X-Business-Id': businessId,
  });

  async function signUp(name: string) {
    const email = emailOf(name);
    await api()
      .post('/api/auth/register')
      .send({ email, password, fullName: `Persona ${name}` })
      .expect(201);
    const login = await api().post('/api/auth/login').send({ email, password });
    tokens[name] = (login.body as { accessToken: string }).accessToken;
  }

  async function createProduct(
    name: string,
    initialStock: number,
  ): Promise<Product> {
    const response = await api()
      .post('/api/products')
      .set(as('owner'))
      .send({ name, price: 2500, cost: 1500, initialStock })
      .expect(201);
    return response.body as Product;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    for (const name of ['owner', 'manager', 'employee']) await signUp(name);
    const business = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .send({ name: `Movimientos ${stamp}` })
      .expect(201);
    businessId = (business.body as { id: string }).id;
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
    const product = await createProduct('Producto con stock inicial', 5);
    productId = product.id;
    variantId = product.variants[0].id;
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  it('crea stock inicial con producto y variante, y lo agrega en el listado', async () => {
    expect((await createProduct('Sin existencias', 0)).stock).toBe(0);

    const detail = await api()
      .get(`/api/products/${productId}`)
      .set(as('owner'))
      .expect(200);
    expect(detail.body).toMatchObject({
      stock: 5,
      variants: [{ id: variantId, stock: 5 }],
    });

    const page = await api()
      .get('/api/products?search=Producto%20con%20stock%20inicial')
      .set(as('owner'))
      .expect(200);
    expect((page.body as { items: Product[] }).items[0].stock).toBe(5);

    const history = await api()
      .get(`/api/inventory/movements?variantId=${variantId}`)
      .set(as('owner'))
      .expect(200);
    const historyPage = history.body as MovementPage;
    expect(historyPage).toMatchObject({
      total: 1,
      items: [
        {
          variantId,
          productName: 'Producto con stock inicial',
          variantName: 'Único',
          type: InventoryMovementType.INITIAL,
          quantity: 5,
          stock: 5,
        },
      ],
    });
  });

  it('crea una variante con stock inicial dentro de la misma operación', async () => {
    const product = await createProduct('Variante con existencias', 0);
    const response = await api()
      .post(`/api/products/${product.id}/variants`)
      .set(as('owner'))
      .send({ name: 'Caja', initialStock: 3 })
      .expect(201);
    const variant = response.body as Variant;
    expect(variant.stock).toBe(3);

    const updated = await api()
      .get(`/api/products/${product.id}`)
      .set(as('owner'))
      .expect(200);
    expect((updated.body as Product).stock).toBe(3);

    const history = await api()
      .get(`/api/inventory/movements?variantId=${variant.id}`)
      .set(as('owner'))
      .expect(200);
    expect((history.body as MovementPage).items[0]).toMatchObject({
      type: InventoryMovementType.INITIAL,
      quantity: 3,
      stock: 3,
    });
  });

  it('registra entradas, salidas y ajustes; stock siempre es la suma', async () => {
    await api()
      .post('/api/inventory/movements')
      .set(as('manager'))
      .send({
        variantId,
        type: InventoryMovementType.PURCHASE,
        quantity: 4,
        unitCost: 1200,
      })
      .expect(201);
    await api()
      .post('/api/inventory/movements')
      .set(as('manager'))
      .send({
        variantId,
        type: InventoryMovementType.SALE,
        quantity: -2,
      })
      .expect(201);
    await api()
      .post('/api/inventory/movements')
      .set(as('manager'))
      .send({
        variantId,
        type: InventoryMovementType.ADJUSTMENT,
        quantity: -1,
        reason: 'Conteo físico',
      })
      .expect(201);

    const stock = await api()
      .get('/api/inventory/stock?search=Producto%20con%20stock%20inicial')
      .set(as('owner'))
      .expect(200);
    const stockPage = stock.body as StockPage;
    expect(stockPage).toMatchObject({
      total: 1,
      items: [{ variantId, stock: 6 }],
    });
    const detail = await api()
      .get(`/api/products/${productId}`)
      .set(as('owner'))
      .expect(200);
    expect(detail.body).toMatchObject({
      stock: 6,
      variants: [{ id: variantId, stock: 6 }],
    });

    const history = await api()
      .get(`/api/inventory/movements?variantId=${variantId}&limit=2&page=1`)
      .set(as('owner'))
      .expect(200);
    const historyPage = history.body as MovementPage;
    expect(historyPage).toMatchObject({ total: 4, limit: 2, pages: 2 });
    expect(historyPage.items[0]).toMatchObject({
      type: InventoryMovementType.ADJUSTMENT,
      reason: 'Conteo físico',
      stock: 6,
      createdByName: 'Persona manager',
    });
    expect(historyPage.items[0].createdBy).toEqual(expect.any(String));
    expect(historyPage.items[1].type).toBe(InventoryMovementType.SALE);

    const purchase = await api()
      .get(
        `/api/inventory/movements?variantId=${variantId}&type=${InventoryMovementType.PURCHASE}`,
      )
      .set(as('employee'))
      .expect(200);
    expect((purchase.body as MovementPage).items[0]).not.toHaveProperty(
      'unitCost',
    );
    const employeeStock = await api()
      .get(`/api/inventory/stock?search=Producto%20con%20stock%20inicial`)
      .set(as('employee'))
      .expect(200);
    expect(
      (employeeStock.body as { items: object[] }).items[0],
    ).not.toHaveProperty('effectiveCost');
  });

  it('rechaza cantidades inválidas, signos erróneos, ajustes sin razón y stock insuficiente', async () => {
    for (const payload of [
      { type: InventoryMovementType.PURCHASE, quantity: -1 },
      { type: InventoryMovementType.SALE, quantity: 1 },
      { type: InventoryMovementType.RETURN, quantity: 0 },
      { type: InventoryMovementType.ADJUSTMENT, quantity: 1 },
    ]) {
      await api()
        .post('/api/inventory/movements')
        .set(as('manager'))
        .send({ variantId, ...payload })
        .expect(400);
    }
    await api()
      .post('/api/inventory/movements')
      .set(as('manager'))
      .send({
        variantId,
        type: InventoryMovementType.SALE,
        quantity: -100,
      })
      .expect(409);
  });

  it('restringe los costos y los permisos de lectura y escritura', async () => {
    await api()
      .post('/api/inventory/movements')
      .set(as('employee'))
      .send({
        variantId,
        type: InventoryMovementType.PURCHASE,
        quantity: 1,
        unitCost: 500,
      })
      .expect(403);
    await api()
      .post('/api/inventory/movements')
      .set(as('employee'))
      .send({
        variantId,
        type: InventoryMovementType.PURCHASE,
        quantity: 1,
      })
      .expect(403);
    await api().get('/api/inventory/stock').set(as('employee')).expect(200);
    await api().get('/api/inventory/movements').set(as('employee')).expect(200);
  });

  it('serializa dos salidas simultáneas de la última unidad', async () => {
    const product = await createProduct('Última unidad concurrente', 1);
    const id = product.variants[0].id;
    const responses = await Promise.all([
      api().post('/api/inventory/movements').set(as('manager')).send({
        variantId: id,
        type: InventoryMovementType.SALE,
        quantity: -1,
      }),
      api().post('/api/inventory/movements').set(as('manager')).send({
        variantId: id,
        type: InventoryMovementType.SALE,
        quantity: -1,
      }),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
    const stock = await api()
      .get(
        `/api/inventory/stock?search=${encodeURIComponent('Última unidad concurrente')}`,
      )
      .set(as('owner'))
      .expect(200);
    const final = await api()
      .get(`/api/products/${product.id}`)
      .set(as('owner'))
      .expect(200);
    expect((final.body as Product).stock).toBe(0);
    expect((final.body as Product).variants[0].stock).toBe(0);
    expect((stock.body as StockPage).items).toMatchObject([
      { variantId: id, stock: 0 },
    ]);
  });
});
