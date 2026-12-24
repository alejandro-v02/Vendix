import { createHash, randomBytes } from 'crypto';

/** Token opaco de 256 bits, seguro para ir en JSON o en un encabezado. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Huella que se guarda en la base de datos en lugar del token. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
