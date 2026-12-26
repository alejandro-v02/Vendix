import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session.store';
import { Workspace } from './workspace';

/** El panel solo se abre con una sesión iniciada o en modo demostración. */
export const authGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  return session.canEnter() ? true : inject(Router).createUrlTree(['/acceso']);
};

/**
 * Con cuenta, antes de abrir el panel debe haber un negocio activo (se recupera al recargar).
 * Si falta elegir o crear uno, o la API no responde, se vuelve a /acceso para resolverlo ahí.
 */
export const workspaceGuard: CanActivateFn = async () => {
  const session = inject(SessionStore);
  const workspace = inject(Workspace);
  const toAccess = inject(Router).createUrlTree(['/acceso']);
  if (session.demo() || workspace.current()) return true;
  try {
    return (await workspace.load()) === 'ready' ? true : toAccess;
  } catch {
    return toAccess;
  }
};

/** Quien ya está dentro no vuelve a la pantalla de acceso; con cuenta pero sin negocio sí, para elegirlo. */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  const inside = session.demo() || (session.signedIn() && session.businessId() !== null);
  return inside ? inject(Router).createUrlTree(['/inicio']) : true;
};
