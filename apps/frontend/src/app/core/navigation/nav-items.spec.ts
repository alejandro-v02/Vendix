import { NAV_ITEMS } from './nav-items';

describe('NAV_ITEMS', () => {
  it('tiene rutas absolutas y sin repetir', () => {
    const paths = NAV_ITEMS.map((item) => item.path);
    expect(paths.every((p) => p.startsWith('/'))).toBe(true);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
