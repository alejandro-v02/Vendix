import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../../core/api/api-error';
import { AuthApi } from '../../core/auth/auth.api';
import { SessionStore } from '../../core/auth/session.store';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';

type State = 'checking' | 'done' | 'failed';

/** Pantalla a la que lleva el enlace de confirmación del correo: lo confirma al abrirla. */
@Component({
  selector: 'app-verify-email',
  imports: [ThemeToggle],
  template: `
    <div class="bg" aria-hidden="true"><i></i><i></i></div>
    <app-theme-toggle class="theme" />
    <main>
      <div class="card vx-glass">
        <h1>Vendix</h1>
        <div class="step">
          @switch (state()) {
            @case ('checking') {
              <div class="done" role="status">
                <span class="spin big" aria-hidden="true"></span>
                <strong>Confirmando tu correo…</strong>
              </div>
            }
            @case ('done') {
              <div class="done" role="status">
                <span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                <strong>¡Correo confirmado!</strong>
                <p class="lead">Ya puedes recuperar tu cuenta si algún día olvidas la contraseña.</p>
              </div>
              <button type="button" class="main" (click)="next()"><span>{{ signedIn() ? 'Ir a mi panel' : 'Iniciar sesión' }}</span></button>
            }
            @case ('failed') {
              <div class="done" role="alert">
                <strong>No pudimos confirmar tu correo</strong>
                <p class="lead">{{ message() }}</p>
              </div>
              <button type="button" class="main" (click)="next()"><span>{{ signedIn() ? 'Ir a mi panel' : 'Ir al acceso' }}</span></button>
            }
          }
        </div>
      </div>
    </main>
  `,
  styleUrl: '../login/auth-card.scss',
  styles: `
    .big { width: 34px; height: 34px; border-width: 3px; border-color: var(--vx-border); border-top-color: var(--vx-primary); }
  `,
})
export class VerifyEmail {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthApi);
  private readonly session = inject(SessionStore);

  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';
  protected readonly state = signal<State>('checking');
  protected readonly message = signal('');
  protected readonly signedIn = this.session.signedIn;

  constructor() {
    // El token sale de la dirección para que no quede en el historial del navegador.
    if (this.token) void this.router.navigate([], { queryParams: { token: null }, queryParamsHandling: 'merge', replaceUrl: true });
    void this.verify();
  }

  private async verify(): Promise<void> {
    if (!this.token) {
      this.fail('El enlace está incompleto. Ábrelo tal como llegó a tu correo o pide uno nuevo desde tu cuenta.');
      return;
    }
    try {
      await firstValueFrom(this.auth.verifyEmail(this.token));
      this.state.set('done');
    } catch (error) {
      this.fail(error instanceof ApiError ? error.message : 'Inténtalo de nuevo en un momento.');
    }
  }

  private fail(message: string): void {
    this.message.set(message);
    this.state.set('failed');
  }

  protected next(): void {
    void this.router.navigateByUrl(this.session.signedIn() ? '/inicio' : '/acceso');
  }
}
