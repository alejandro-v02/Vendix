import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../../core/api/api-error';
import { AuthApi } from '../../core/auth/auth.api';
import { BusinessSummary } from '../../core/auth/business.api';
import { SessionStore } from '../../core/auth/session.store';
import { Workspace, WorkspaceStep } from '../../core/auth/workspace';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';
import { emailError, nameError, passwordError } from './login-rules';

type Step = 'auth' | 'create' | 'choose';
type Mode = 'login' | 'register';

/** Acceso: iniciar sesión o crear la cuenta, y después elegir o crear el negocio con el que se trabaja. */
@Component({
  selector: 'app-login',
  imports: [ThemeToggle],
  template: `
    <app-theme-toggle class="theme" />
    <main>
      <div class="card vx-glass">
        <h1>Vendix</h1>

        @switch (step()) {
          @case ('auth') {
            <div class="tabs" role="tablist" aria-label="Acceso">
              <button type="button" role="tab" [class.on]="mode() === 'login'" [attr.aria-selected]="mode() === 'login'" (click)="setMode('login')">Iniciar sesión</button>
              <button type="button" role="tab" [class.on]="mode() === 'register'" [attr.aria-selected]="mode() === 'register'" (click)="setMode('register')">Crear cuenta</button>
            </div>
            <form novalidate (submit)="$event.preventDefault(); submitAuth()">
              @if (mode() === 'register') {
                <label>Tu nombre
                  <input name="fullName" autocomplete="name" placeholder="Ana Pérez" [value]="fullName()" (input)="fullName.set($any($event.target).value)" [attr.aria-invalid]="shown('fullName')" />
                  @if (shown('fullName'); as msg) { <em role="alert">{{ msg }}</em> }
                </label>
              }
              <label>Correo
                <input name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" [value]="email()" (input)="email.set($any($event.target).value)" [attr.aria-invalid]="shown('email')" />
                @if (shown('email'); as msg) { <em role="alert">{{ msg }}</em> }
              </label>
              <label>Contraseña
                <input name="password" type="password" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" placeholder="••••••••" [value]="password()" (input)="password.set($any($event.target).value)" [attr.aria-invalid]="shown('password')" />
                @if (shown('password'); as msg) { <em role="alert">{{ msg }}</em> }
              </label>
              @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
              <button type="submit" class="main" [disabled]="busy()">{{ busy() ? 'Un momento…' : mode() === 'login' ? 'Iniciar sesión' : 'Crear cuenta' }}</button>
            </form>
            <button type="button" class="ghost" [disabled]="busy()" (click)="enterDemo()">Probar con datos de ejemplo</button>
          }
          @case ('create') {
            <p class="lead">Crea tu primer negocio para empezar</p>
            <form novalidate (submit)="$event.preventDefault(); submitBusiness()">
              <label>Nombre del negocio
                <input name="business" placeholder="Tienda La Esquina" [value]="businessName()" (input)="businessName.set($any($event.target).value)" [attr.aria-invalid]="shown('business')" />
                @if (shown('business'); as msg) { <em role="alert">{{ msg }}</em> }
              </label>
              @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
              <button type="submit" class="main" [disabled]="busy()">{{ busy() ? 'Creando…' : 'Crear negocio' }}</button>
            </form>
            <button type="button" class="ghost" (click)="leave()">Salir</button>
          }
          @case ('choose') {
            <p class="lead">¿Con qué negocio quieres trabajar?</p>
            <div class="list">
              @for (b of businesses(); track b.id) {
                <button type="button" [disabled]="busy()" (click)="choose(b)"><strong>{{ b.name }}</strong><small>{{ roleLabel(b) }}</small></button>
              }
            </div>
            @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
            <button type="button" class="ghost" (click)="leave()">Salir</button>
          }
        }
      </div>
    </main>
  `,
  styles: `
    .theme { position: fixed; top: 16px; right: 16px; }
    main { display: grid; place-items: center; align-content: center; min-height: 100vh; padding: 16px; box-sizing: border-box; }
    .card { height: fit-content; display: flex; flex-direction: column; gap: 14px; width: min(400px, 100%); box-sizing: border-box; padding: 30px 28px; animation: vx-in 0.6s cubic-bezier(0.22, 0.8, 0.2, 1) backwards; }
    form { display: flex; flex-direction: column; gap: 14px; }
    h1 { margin: 0; text-align: center; background: linear-gradient(90deg, var(--vx-primary), var(--vx-good)); -webkit-background-clip: text; background-clip: text; color: transparent; font-size: 34px; }
    .lead { margin: 0; color: var(--vx-muted); text-align: center; }
    .tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border: 1px solid var(--vx-border); border-radius: 14px; }
    .tabs button { min-height: 38px; border: 0; border-radius: 10px; background: transparent; color: var(--vx-muted); font: 600 14px Inter, system-ui, sans-serif; cursor: pointer; transition: background 0.3s ease, color 0.3s ease; }
    .tabs button.on { background: var(--vx-hover); color: var(--vx-text); }
    label { display: flex; flex-direction: column; gap: 6px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    input { min-height: 46px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover); color: var(--vx-text); font: inherit; transition: border-color 0.3s ease; }
    input:focus { border-color: var(--vx-primary); outline: none; }
    input[aria-invalid='true'] { border-color: var(--vx-danger, #e5484d); }
    em { color: var(--vx-danger, #e5484d); font-size: 12px; font-style: normal; font-weight: 500; }
    .error { margin: 0; padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--vx-danger, #e5484d) 14%, transparent); color: var(--vx-danger, #e5484d); font-size: 13px; }
    .main { min-height: 48px; margin-top: 4px; border: 0; border-radius: 12px; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; font: 700 15px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s ease, opacity 0.3s ease; }
    .main:hover:not(:disabled) { transform: translateY(-2px); }
    .main:disabled, .ghost:disabled, .list button:disabled { opacity: 0.6; cursor: progress; }
    .ghost { min-height: 40px; border: 0; background: transparent; color: var(--vx-muted); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; }
    .ghost:hover:not(:disabled) { color: var(--vx-text); }
    .list { display: flex; flex-direction: column; gap: 8px; }
    .list button { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; padding: 12px 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-text); font: inherit; text-align: left; cursor: pointer; transition: border-color 0.3s ease; }
    .list button:hover:not(:disabled) { border-color: var(--vx-primary); }
    .list small { color: var(--vx-muted); }
    @keyframes vx-in { from { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.97); } }
    @media (prefers-reduced-motion: reduce) { .card { animation: none; } .main, .tabs button { transition: none; } }
  `,
})
export class Login {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly workspace = inject(Workspace);

  protected readonly mode = signal<Mode>('login');
  protected readonly step = signal<Step>(this.session.signedIn() ? 'choose' : 'auth');
  protected readonly fullName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly businessName = signal('');
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);
  private readonly submitted = signal(false);
  protected readonly businesses = this.workspace.businesses;

  private readonly errors = computed<Record<string, string | null>>(() => ({
    fullName: this.mode() === 'register' ? nameError(this.fullName(), 'Tu nombre', 120) : null,
    email: emailError(this.email()),
    password: passwordError(this.password(), this.mode() === 'register'),
    business: nameError(this.businessName(), 'El nombre del negocio', 150),
  }));

  constructor() {
    // Con sesión pero sin negocio elegido (por ejemplo, tras recargar) se retoma donde quedó.
    if (this.session.signedIn()) void this.resume();
  }

  /** El mensaje de un campo, solo después de intentar enviar. */
  protected shown(field: string): string | null {
    return this.submitted() ? this.errors()[field] : null;
  }

  protected setMode(mode: Mode): void {
    this.mode.set(mode);
    this.submitted.set(false);
    this.failure.set(null);
  }

  protected roleLabel(b: BusinessSummary): string {
    return { OWNER: 'Dueño', ADMIN: 'Administrador', MANAGER: 'Encargado', EMPLOYEE: 'Empleado' }[b.role] ?? b.role;
  }

  protected async submitAuth(): Promise<void> {
    this.submitted.set(true);
    const e = this.errors();
    if (e['email'] || e['password'] || e['fullName']) return;
    await this.run(async () => {
      const email = this.email().trim();
      if (this.mode() === 'register') {
        await firstValueFrom(this.auth.register(email, this.password(), this.fullName().trim()));
      }
      await firstValueFrom(this.auth.login(email, this.password()));
      this.password.set('');
      await this.afterSignIn(await this.workspace.load());
    });
  }

  protected async submitBusiness(): Promise<void> {
    this.submitted.set(true);
    if (this.errors()['business']) return;
    await this.run(async () => {
      await this.workspace.create(this.businessName().trim());
      await this.router.navigateByUrl('/inicio');
    });
  }

  protected async choose(b: BusinessSummary): Promise<void> {
    await this.run(async () => {
      await this.workspace.select(b.id);
      await this.router.navigateByUrl('/inicio');
    });
  }

  protected enterDemo(): void {
    this.session.enterDemo();
    void this.router.navigateByUrl('/inicio');
  }

  protected async leave(): Promise<void> {
    await firstValueFrom(this.auth.logout()).catch(() => undefined);
    this.workspace.reset();
    this.submitted.set(false);
    this.failure.set(null);
    this.step.set('auth');
  }

  private async resume(): Promise<void> {
    await this.run(async () => this.afterSignIn(await this.workspace.load()));
  }

  private async afterSignIn(next: WorkspaceStep): Promise<void> {
    this.submitted.set(false);
    if (next === 'ready') {
      await this.router.navigateByUrl('/inicio');
    } else {
      this.step.set(next);
    }
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.failure.set(null);
    try {
      await action();
    } catch (error) {
      this.failure.set(error instanceof ApiError ? error.message : 'No pudimos completar la acción. Inténtalo de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }
}
