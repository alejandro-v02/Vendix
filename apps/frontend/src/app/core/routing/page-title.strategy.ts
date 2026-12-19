import { Injectable, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

const APP_NAME = 'Vendix';

/** Toma el `title` de la ruta activa para la pestaña del navegador y la barra superior. */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly browserTitle = inject(Title);
  private readonly current = signal(APP_NAME);

  readonly pageTitle = this.current.asReadonly();

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    this.current.set(title ?? APP_NAME);
    this.browserTitle.setTitle(title ? `${title} · ${APP_NAME}` : APP_NAME);
  }
}
