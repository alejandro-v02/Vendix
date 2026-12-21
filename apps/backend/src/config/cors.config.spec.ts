import { buildCorsOptions } from './cors.config';

describe('buildCorsOptions', () => {
  it('permite por defecto el frontend local', () => {
    expect(buildCorsOptions({}).origin).toEqual(['http://localhost:4200']);
  });

  it('acepta varios orígenes y limpia espacios', () => {
    const options = buildCorsOptions({
      FRONTEND_URL: 'https://vendix.com.co, https://app.vendix.com.co ,',
    });
    expect(options.origin).toEqual([
      'https://vendix.com.co',
      'https://app.vendix.com.co',
    ]);
  });

  it('nunca abre la API a cualquier origen', () => {
    expect(
      buildCorsOptions({ FRONTEND_URL: 'https://vendix.com.co' }).origin,
    ).not.toBe('*');
    expect(buildCorsOptions({}).origin).not.toBe(true);
  });
});
