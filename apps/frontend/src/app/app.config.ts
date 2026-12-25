import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { PreloadAllModules, provideRouter, TitleStrategy, withPreloading } from '@angular/router';

import { apiErrorInterceptor } from './core/api/api-error';
import { authInterceptor } from './core/auth/auth.interceptor';
import { PageTitleStrategy } from './core/routing/page-title.strategy';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Las pantallas se descargan en segundo plano para que cambiar de módulo sea inmediato.
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(withFetch(), withInterceptors([apiErrorInterceptor, authInterceptor])),
    { provide: TitleStrategy, useExisting: PageTitleStrategy },
  ]
};
