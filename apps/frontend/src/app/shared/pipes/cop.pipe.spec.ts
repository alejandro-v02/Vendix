import { CopPipe } from './cop.pipe';

// Intl separa el símbolo con un espacio duro; se normaliza para comparar.
const format = (v: Parameters<CopPipe['transform']>[0]) => new CopPipe().transform(v).replace(/\u00a0/g, ' ');

describe('CopPipe', () => {
  it('da formato de pesos con puntos de mil y sin decimales', () => {
    expect(format(1284500)).toBe('$ 1.284.500');
    expect(format(0)).toBe('$ 0');
  });

  it('acepta textos numéricos como los que devuelve PostgreSQL', () => {
    expect(format('59900.00')).toBe('$ 59.900');
  });

  it('devuelve vacío si no hay un número', () => {
    expect(format(null)).toBe('');
    expect(format(undefined)).toBe('');
    expect(format('abc')).toBe('');
  });
});
