const MAX_LENGTH = 80;

/**
 * Convierte un nombre en un identificador para la dirección de la tienda:
 * sin tildes, en minúsculas y con guiones ("Tienda La Esquina" → "tienda-la-esquina").
 * Devuelve cadena vacía si el nombre no tiene letras ni números.
 */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_LENGTH)
    .replace(/-+$/g, '');
}

/** Variante con número para cuando el identificador ya está tomado: "tienda", "tienda-2"… */
export function withSuffix(slug: string, attempt: number): string {
  if (attempt <= 1) return slug;
  const suffix = `-${attempt}`;
  return slug.slice(0, MAX_LENGTH - suffix.length).replace(/-+$/g, '') + suffix;
}
