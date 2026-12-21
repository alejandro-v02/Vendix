import { search } from './search-index';

describe('buscador general', () => {
  it('ignora tildes y dice en qué módulo está cada resultado', () => {
    const results = search('camiseta basica');
    expect(results.length).toBeGreaterThan(0);
    expect(results.map((r) => r.where)).toContain('Inventario');
  });

  it('no devuelve nada con la consulta vacía', () => {
    expect(search('  ')).toEqual([]);
  });
});
