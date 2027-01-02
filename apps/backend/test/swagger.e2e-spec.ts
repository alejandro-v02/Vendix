import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

interface Operation {
  responses: Record<string, unknown>;
}
type Paths = Record<string, Record<string, Operation>>;

describe('Documentación Swagger (e2e)', () => {
  let app: INestApplication;
  let paths: Paths;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    paths = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().addBearerAuth().build(),
    ).paths as Paths;
  }, 30_000);

  afterAll(() => app.close());

  it('documenta todas las rutas de acceso y sesión', () => {
    for (const [route, method] of [
      ['/api/auth/register', 'post'],
      ['/api/auth/login', 'post'],
      ['/api/auth/refresh', 'post'],
      ['/api/auth/logout', 'post'],
      ['/api/auth/logout-all', 'post'],
      ['/api/auth/me', 'get'],
    ]) {
      expect(paths[route]?.[method]).toBeDefined();
    }
  });

  it('describe los errores que el cliente debe manejar', () => {
    expect(paths['/api/auth/login'].post.responses).toHaveProperty('401');
    expect(paths['/api/auth/login'].post.responses).toHaveProperty('429');
    expect(paths['/api/auth/register'].post.responses).toHaveProperty('409');
    expect(paths['/api/auth/refresh'].post.responses).toHaveProperty('401');
    expect(paths['/api/auth/logout'].post.responses).toHaveProperty('204');
  });

  it('documenta el catálogo de inventario con sus errores', () => {
    for (const [route, method] of [
      ['/api/categories', 'get'],
      ['/api/categories', 'post'],
      ['/api/categories/{id}', 'patch'],
      ['/api/categories/{id}', 'delete'],
      ['/api/products', 'get'],
      ['/api/products', 'post'],
      ['/api/products/{id}', 'get'],
      ['/api/products/{id}', 'patch'],
      ['/api/products/{id}', 'delete'],
    ]) {
      const operation = paths[route]?.[method];
      expect(operation).toBeDefined();
      expect(operation.responses).toHaveProperty('403');
    }
    expect(paths['/api/categories'].post.responses).toHaveProperty('409');
    expect(paths['/api/products/{id}'].get.responses).toHaveProperty('404');
  });

  it('documenta las rutas de variantes y sus errores', () => {
    for (const [route, method] of [
      ['/api/products/{productId}/variants', 'get'],
      ['/api/products/{productId}/variants', 'post'],
      ['/api/products/{productId}/variants/{id}', 'patch'],
      ['/api/products/{productId}/variants/{id}', 'delete'],
      ['/api/variants/lookup', 'get'],
    ]) {
      const operation = paths[route]?.[method];
      expect(operation).toBeDefined();
      expect(operation.responses).toHaveProperty('403');
    }
    expect(
      paths['/api/products/{productId}/variants'].post.responses,
    ).toHaveProperty('409');
    expect(
      paths['/api/products/{productId}/variants/{id}'].delete.responses,
    ).toHaveProperty('409');
    expect(paths['/api/variants/lookup'].get.responses).toHaveProperty('404');
  });

  it('documenta movimientos, historial y stock con sus errores', () => {
    for (const [route, method] of [
      ['/api/inventory/movements', 'post'],
      ['/api/inventory/movements', 'get'],
      ['/api/inventory/stock', 'get'],
    ]) {
      const operation = paths[route]?.[method];
      expect(operation).toBeDefined();
      expect(operation.responses).toHaveProperty('403');
    }
    expect(paths['/api/inventory/movements'].post.responses).toHaveProperty(
      '409',
    );
    expect(paths['/api/inventory/movements'].post.responses).toHaveProperty(
      '404',
    );
  });
});
