import { QueryFailedError } from 'typeorm';

/** Postgres rechazó el dato por un índice único (código 23505). */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === '23505'
  );
}
