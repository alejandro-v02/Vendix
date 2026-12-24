import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Access } from './access.service';

/** Cierra el paso a un módulo si el rol no lo puede abrir, aunque escriba la dirección a mano. */
export const moduleGuard: CanActivateFn = (route) => {
  const access = inject(Access);
  if (access.canOpen(`/${route.routeConfig?.path ?? ''}`)) return true;
  access.deny();
  return inject(Router).createUrlTree(['/inicio']);
};
