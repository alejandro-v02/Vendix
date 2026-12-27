import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../../core/api/api-error';
import { AuthApi } from '../../core/auth/auth.api';
import { SessionStore } from '../../core/auth/session.store';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';
import { passwordError, passwordStrength } from '../login/login-rules';

/** Pantalla a la que lleva el enlace del correo: elegir una contraseña nueva. */
@Component({
  selector: 'app-reset-password',
  imports: [ThemeToggle],
  template: `
    <div class="bg" aria-hidden="true"><i></i><i></i></div>
    <app-theme-toggle class="theme" />
    <main>
      <div class="card vx-glass">
        <h1>Vendix</h1>
        <div class="step">
          @if (done()) {
            <div class="done" role="status">
              <span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
              <strong>Contraseña cambiada</strong>
              <p class="lead">Por seguridad cerramos tus sesiones abiertas. Entra con tu contraseña nueva.</p>
            </div>
            <button type="button" class="main" (click)="toLogin()"><span>Iniciar sesión</span></button>
          } @else if (!token) {
            <div class="done" role="alert">
              <strong>Enlace incompleto</strong>
              <p class="lead">Abre el enlace tal como llegó a tu correo o pide uno nuevo.</p>
            </div>
            <button type="button" class="main" (click)="toLogin()"><span>Pedir un enlace nuevo</span></button>
          } @else {
            <p class="lead">Elige tu contraseña nueva</p>
            <form novalidate (submit)="$event.preventDefault(); submit()">
              <label>Contraseña nueva
                <span class="pass">
                  <input name="password" [type]="show() ? 'text' : 'password'" autocomplete="new-password" placeholder="Mínimo 8 caracteres" [value]="password()" (input)="password.set($any($event.target).value)" [attr.aria-invalid]="shown('password') ? true : null" [attr.data-shake]="shake('password')" />
                  <button type="button" class="peek" [attr.aria-pressed]="show()" (click)="show.set(!show())">{{ show() ? 'Ocultar' : 'Mostrar' }}</button>
                </span>
                @if (shown('password'); as msg) { <em role="alert">{{ msg }}</em> }
              </label>
              <div class="meter" [class.open]="password().length > 0" aria-live="polite">
                <div>
                  <span class="bar"><i [style.width.%]="strength().score * 25" [attr.data-level]="strength().score"></i></span>
                  <small>Seguridad: {{ strength().label }}</small>
                </div>
              </div>
              <label>Repite la contraseña
                <input name="confirm" [type]="show() ? 'text' : 'password'" autocomplete="new-password" placeholder="••••••••" [value]="confirm()" (input)="confirm.set($any($event.target).value)" [attr.aria-invalid]="shown('confirm') ? true : null" [attr.data-shake]="shake('confirm')" />
                @if (shown('confirm'); as msg) { <em role="alert">{{ msg }}</em> }
              </label>
              @if (failure()) {
                <p class="error" role="alert">{{ failure() }}</p>
                @if (linkProblem()) { <button type="button" class="ghost" (click)="toLogin()">Pedir un enlace nuevo</button> }
              }
              <button type="submit" class="main" [disabled]="busy()">
                @if (busy()) { <span class="spin" aria-hidden="true"></span> }
                <span>{{ busy() ? 'Guardando…' : 'Cambiar contraseña' }}</span>
              </button>
            </form>
          }
        </div>
      </div>
    </main>
  `,
  styleUrl: '../login/auth-card.scss',
})
export class ResetPassword {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthApi);
  private readonly session = inject(SessionStore);

  /** El token se lee una vez y se quita de la dirección para que no quede en el historial. */
  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly linkProblem = signal(false);
  private readonly submitted = signal(false);
  private readonly attempts = signal(0);
  protected readonly strength = computed(() => passwordStrength(this.password()));

  private readonly errors = computed<Record<string, string | null>>(() => ({
    password: passwordError(this.password(), true),
    confirm: this.confirm() === this.password() ? null : 'Las contraseñas no coinciden',
  }));

  constructor() {
    if (this.token) void this.router.navigate([], { queryParams: { token: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected shown(field: string): string | null {
    return this.submitted() ? this.errors()[field] : null;
  }

  protected shake(field: string): string | null {
    return this.shown(field) ? String(this.attempts() % 2) : null;
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    const e = this.errors();
    if (e['password'] || e['confirm']) {
      this.attempts.update((n) => n + 1);
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    this.linkProblem.set(false);
    try {
      await firstValueFrom(this.auth.resetPassword(this.token, this.password()));
      this.session.clear(); // la API cerró todas las sesiones
      this.password.set('');
      this.confirm.set('');
      this.done.set(true);
    } catch (error) {
      this.attempts.update((n) => n + 1);
      this.linkProblem.set(error instanceof ApiError && error.status === 400 && !error.details.some((d) => /contraseña/i.test(d)));
      this.failure.set(error instanceof ApiError ? error.message : 'No pudimos cambiar la contraseña. Inténtalo de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  protected toLogin(): void {
    void this.router.navigateByUrl('/acceso');
  }
}
