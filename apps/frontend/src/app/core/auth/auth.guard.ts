import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session.store';

/** El panel solo se abre con una sesión iniciada o en modo demostración. */
export const authGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  return session.canEnter() ? true : inject(Router).createUrlTree(['/acceso']);
};

/** Quien ya tiene sesión no vuelve a la pantalla de acceso: pasa directo al panel. */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  return session.canEnter() ? inject(Router).createUrlTree(['/inicio']) : true;
};
