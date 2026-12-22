import { slugify, withSuffix } from './slug';

describe('slugify', () => {
  it('quita tildes, pasa a minúsculas y usa guiones', () => {
    expect(slugify('Tienda La Esquina')).toBe('tienda-la-esquina');
    expect(slugify('  Café & Más  Ñandú ')).toBe('cafe-mas-nandu');
  });

  it('no deja guiones al inicio ni al final', () => {
    expect(slugify('--¡Hola!--')).toBe('hola');
  });

  it('devuelve vacío si no hay letras ni números', () => {
    expect(slugify('¡¡¡ ???')).toBe('');
  });

  it('respeta el largo máximo sin terminar en guion', () => {
    const slug = slugify('a'.repeat(79) + ' b');
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('withSuffix', () => {
  it('el primer intento no cambia el identificador', () => {
    expect(withSuffix('tienda', 1)).toBe('tienda');
  });

  it('los siguientes agregan un número', () => {
    expect(withSuffix('tienda', 2)).toBe('tienda-2');
    expect(withSuffix('tienda', 10)).toBe('tienda-10');
  });

  it('cabe en el largo máximo', () => {
    expect(withSuffix('a'.repeat(80), 12).length).toBe(80);
  });
});
