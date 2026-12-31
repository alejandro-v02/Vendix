import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Variant {
  id: string;
  productId: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  price: number | null;
  effectivePrice: number;
  effectiveCost?: number;
  minStock: number;
}

interface Product {
  id: string;
  name: string;
  variants: Variant[];
}

describe('Variantes de producto (e2e)', () => {
  let app: INestApplication<App>;
  const stamp = Date.now();
  const password = 'Clave-segura-1';
  const emailOf = (name: string) => `variant-${name}-${stamp}@ejemplo.com`;
  const tokens: Record<string, string> = {};
  let businessId: string;
  let productId: string;
  let defaultVariantId: string;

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
    const business = await api()
      .post('/api/businesses')
      .set('Authorization', `Bearer ${tokens.owner}`)
      .send({ name: `Variantes ${stamp}` })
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

    const created = await api()
      .post('/api/products')
      .set(as('owner'))
      .send({ name: 'Camisa', price: 2500, cost: 1500 })
      .expect(201);
    const product = created.body as Product;
    productId = product.id;
    defaultVariantId = product.variants[0].id;
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  it('crea cada producto con una variante Único que hereda sus importes', async () => {
    const product = (
      await api().get(`/api/products/${productId}`).set(as('owner')).expect(200)
    ).body as Product;
    expect(product.variants).toHaveLength(1);
    expect(product.variants[0]).toMatchObject({
      id: defaultVariantId,
      name: 'Único',
      sku: null,
      barcode: null,
      effectivePrice: 2500,
      effectiveCost: 1500,
    });
    await api()
      .get(`/api/products/${productId}/variants`)
      .set(as('owner'))
      .expect(200);
  });

  it('normaliza el SKU y rechaza duplicados en el mismo negocio', async () => {
    const created = await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({
        name: 'M / Rojo',
        sku: ' cam  - roj m ',
        barcode: '7701234567890',
        price: 3100,
        cost: 2000,
        minStock: 4,
      })
      .expect(201);
    expect(created.body).toMatchObject({
      name: 'M / Rojo',
      sku: 'CAM-ROJM',
      barcode: '7701234567890',
      effectivePrice: 3100,
      effectiveCost: 2000,
      minStock: 4,
    });

    await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({ name: 'Repetida', sku: 'cam - roj m' })
      .expect(409);
    await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({ name: 'Repetida', barcode: '7701234567890' })
      .expect(409);
  });

  it('permite editar los campos enviados y heredar de nuevo el precio', async () => {
    const created = await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({ name: 'Grande', sku: 'GRANDE', price: 3000 })
      .expect(201);
    const id = (created.body as Variant).id;
    const updated = await api()
      .patch(`/api/products/${productId}/variants/${id}`)
      .set(as('manager'))
      .send({ name: 'Grande / Azul', price: null, minStock: 2 })
      .expect(200);
    expect(updated.body).toMatchObject({
      name: 'Grande / Azul',
      price: null,
      effectivePrice: 2500,
      minStock: 2,
    });
  });

  it('oculta el costo y prohíbe consultarlo o cambiarlo sin costs.view', async () => {
    const list = await api()
      .get(`/api/products/${productId}/variants`)
      .set(as('employee'))
      .expect(200);
    expect(
      (list.body as Variant[]).every((item) => !('effectiveCost' in item)),
    ).toBe(true);
    await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('employee'))
      .send({ name: 'Empleado', cost: 1 })
      .expect(403);
    await api()
      .patch(`/api/products/${productId}/variants/${defaultVariantId}`)
      .set(as('employee'))
      .send({ cost: null })
      .expect(403);
  });

  it('busca por SKU normalizado o código exacto y responde 404 si no existe', async () => {
    const variant = await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({
        name: 'S / Negro',
        sku: 'SKU 01',
        barcode: '7700000000001',
      })
      .expect(201);

    const bySku = await api()
      .get(`/api/variants/lookup?code=${encodeURIComponent('sku 01')}`)
      .set(as('owner'))
      .expect(200);
    expect(bySku.body).toMatchObject({
      id: (variant.body as Variant).id,
      productId,
      productName: 'Camisa',
      sku: 'SKU01',
    });
    const byBarcode = await api()
      .get('/api/variants/lookup?code=7700000000001')
      .set(as('owner'))
      .expect(200);
    expect((byBarcode.body as Variant).id).toBe((variant.body as Variant).id);
    await api()
      .get('/api/variants/lookup?code=no-existe')
      .set(as('owner'))
      .expect(404);
  });

  it('no permite borrar la última variante y borra lógicamente las demás', async () => {
    const solo = await api()
      .post('/api/products')
      .set(as('owner'))
      .send({ name: 'Producto solo', price: 1000 })
      .expect(201);
    const soloProduct = solo.body as Product;
    await api()
      .delete(
        `/api/products/${soloProduct.id}/variants/${soloProduct.variants[0].id}`,
      )
      .set(as('owner'))
      .expect(409);

    const additional = await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({ name: 'Para borrar' })
      .expect(201);
    await api()
      .delete(
        `/api/products/${productId}/variants/${(additional.body as Variant).id}`,
      )
      .set(as('manager'))
      .expect(204);
  });

  it('valida los campos y permisos de las rutas', async () => {
    await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('manager'))
      .send({ name: '', sku: 'x'.repeat(61) })
      .expect(400);
    await api()
      .get(`/api/products/${productId}/variants`)
      .set(as('employee'))
      .expect(200);
    await api()
      .post(`/api/products/${productId}/variants`)
      .set(as('employee'))
      .send({ name: 'No autorizado' })
      .expect(403);
  });
});
