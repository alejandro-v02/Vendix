import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ROLE_LABELS } from '../../core/access/access';
import { ApiError } from '../../core/api/api-error';
import { AuthApi } from '../../core/auth/auth.api';
import { BusinessSummary } from '../../core/auth/business.api';
import { SessionStore } from '../../core/auth/session.store';
import { Workspace, WorkspaceStep } from '../../core/auth/workspace';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';
import { emailError, nameError, passwordError, passwordStrength } from './login-rules';

/** Lo que dura la salida de la tarjeta antes de abrir el panel. */
const EXIT_MS = 320;

type Step = 'auth' | 'create' | 'choose';
type Mode = 'login' | 'register';

/** Acceso: iniciar sesión o crear la cuenta, y después elegir o crear el negocio con el que se trabaja. */
@Component({
  selector: 'app-login',
  imports: [ThemeToggle],
  template: `
    <div class="bg" aria-hidden="true"><i></i><i></i></div>
    <app-theme-toggle class="theme" />
    <main>
      <div class="card vx-glass" #card [class.leaving]="leaving()">
        <h1>Vendix</h1>

        @switch (step()) {
          @case ('auth') {
            <div class="step" animate.leave="step-out">
              <div class="tabs" role="tablist" aria-label="Acceso" [attr.data-mode]="mode()">
                <button type="button" role="tab" [class.on]="mode() === 'login'" [attr.aria-selected]="mode() === 'login'" (click)="setMode('login')">Iniciar sesión</button>
                <button type="button" role="tab" [class.on]="mode() === 'register'" [attr.aria-selected]="mode() === 'register'" (click)="setMode('register')">Crear cuenta</button>
              </div>
              <form novalidate (submit)="$event.preventDefault(); submitAuth()">
                <div class="extra" [class.open]="mode() === 'register'" [attr.inert]="mode() === 'register' ? null : ''">
                  <div><div class="inner">
                    <label>Tu nombre
                      <input name="fullName" autocomplete="name" placeholder="Ana Pérez" [value]="fullName()" (input)="fullName.set($any($event.target).value)" [attr.aria-invalid]="shown('fullName') ? true : null" [attr.data-shake]="shake('fullName')" />
                      @if (shown('fullName'); as msg) { <em role="alert">{{ msg }}</em> }
                    </label>
                  </div></div>
                </div>
                <label>Correo
                  <input name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" [value]="email()" (input)="email.set($any($event.target).value)" [attr.aria-invalid]="shown('email') ? true : null" [attr.data-shake]="shake('email')" />
                  @if (shown('email'); as msg) { <em role="alert">{{ msg }}</em> }
                </label>
                <label>Contraseña
                  <span class="pass">
                    <input name="password" [type]="showPassword() ? 'text' : 'password'" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" placeholder="••••••••" [value]="password()" (input)="password.set($any($event.target).value)" [attr.aria-invalid]="shown('password') ? true : null" [attr.data-shake]="shake('password')" />
                    <button type="button" class="peek" [attr.aria-pressed]="showPassword()" (click)="showPassword.set(!showPassword())">{{ showPassword() ? 'Ocultar' : 'Mostrar' }}</button>
                  </span>
                  @if (shown('password'); as msg) { <em role="alert">{{ msg }}</em> }
                </label>
                <div class="meter" [class.open]="mode() === 'register' && password().length > 0" aria-live="polite">
                  <div>
                    <span class="bar"><i [style.width.%]="strength().score * 25" [attr.data-level]="strength().score"></i></span>
                    <small>Seguridad: {{ strength().label }}</small>
                  </div>
                </div>
                @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
                <button type="submit" class="main" [disabled]="busy()">
                  @if (busy()) { <span class="spin" aria-hidden="true"></span> }
                  <span>{{ busy() ? 'Un momento…' : mode() === 'login' ? 'Iniciar sesión' : 'Crear cuenta' }}</span>
                </button>
              </form>
              <button type="button" class="ghost" [disabled]="busy()" (click)="enterDemo()">Probar con datos de ejemplo</button>
            </div>
          }
          @case ('create') {
            <div class="step" animate.leave="step-out">
              <p class="lead">Crea tu primer negocio para empezar</p>
              <form novalidate (submit)="$event.preventDefault(); submitBusiness()">
                <label>Nombre del negocio
                  <input name="business" placeholder="Tienda La Esquina" [value]="businessName()" (input)="businessName.set($any($event.target).value)" [attr.aria-invalid]="shown('business') ? true : null" [attr.data-shake]="shake('business')" />
                  @if (shown('business'); as msg) { <em role="alert">{{ msg }}</em> }
                </label>
                @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
                <button type="submit" class="main" [disabled]="busy()">
                  @if (busy()) { <span class="spin" aria-hidden="true"></span> }
                  <span>{{ busy() ? 'Creando…' : 'Crear negocio' }}</span>
                </button>
              </form>
              <button type="button" class="ghost" (click)="leave()">Salir</button>
            </div>
          }
          @case ('choose') {
            <div class="step" animate.leave="step-out">
              <p class="lead">¿Con qué negocio quieres trabajar?</p>
              <div class="list">
                @for (b of businesses(); track b.id) {
                  <button type="button" [disabled]="busy()" (click)="choose(b)"><strong>{{ b.name }}</strong><small>{{ roleLabel(b) }}</small></button>
                }
              </div>
              @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
              <button type="button" class="ghost" (click)="leave()">Salir</button>
            </div>
          }
        }
      </div>
    </main>
  `,
  styles: `
    :host { --spring: cubic-bezier(0.34, 1.35, 0.5, 1); --smooth: cubic-bezier(0.22, 0.8, 0.2, 1); display: block; }
    .theme { position: fixed; top: 16px; right: 16px; z-index: 2; }

    /* Fondo: dos manchas de color que derivan despacio */
    .bg { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
    .bg i { position: absolute; width: 46vmax; height: 46vmax; border-radius: 50%; filter: blur(70px); opacity: 0.55; will-change: transform; }
    .bg i:first-child { top: -18vmax; left: -12vmax; background: color-mix(in srgb, var(--vx-primary) 30%, transparent); animation: drift-a 22s ease-in-out infinite alternate; }
    .bg i:last-child { right: -14vmax; bottom: -20vmax; background: color-mix(in srgb, var(--vx-violet) 24%, transparent); animation: drift-b 26s ease-in-out infinite alternate; }

    main { position: relative; z-index: 1; display: grid; place-items: center; align-content: center; min-height: 100vh; padding: 16px; box-sizing: border-box; }
    .card { position: relative; height: fit-content; display: flex; flex-direction: column; gap: 14px; width: min(400px, 100%); box-sizing: border-box; padding: 30px 28px; animation: card-in 0.8s var(--spring) backwards; transition: transform 0.45s var(--smooth), opacity 0.35s ease, filter 0.35s ease; }
    .card.leaving { transform: scale(1.04); opacity: 0; filter: blur(6px); pointer-events: none; }
    h1 { margin: 0; text-align: center; background: linear-gradient(90deg, var(--vx-primary), var(--vx-good)); -webkit-background-clip: text; background-clip: text; color: transparent; font-size: 34px; animation: logo-in 0.9s var(--spring) 0.1s backwards; }

    /* Cada paso entra deslizando y sus elementos aparecen en cascada */
    .step { display: flex; flex-direction: column; gap: 14px; animation: step-in 0.6s var(--spring) backwards; }
    .step > * { animation: rise 0.6s var(--spring) backwards; }
    .step > :nth-child(1) { animation-delay: 0.04s; }
    .step > :nth-child(2) { animation-delay: 0.1s; }
    .step > :nth-child(3) { animation-delay: 0.16s; }
    .step > :nth-child(4) { animation-delay: 0.22s; }
    form { display: flex; flex-direction: column; }
    form > * + * { margin-top: 14px; }
    form > .extra + * { margin-top: 0; }
    .lead { margin: 0; color: var(--vx-muted); text-align: center; }

    /* Pestañas: la pastilla se desliza con rebote hacia la elegida */
    .tabs { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border: 1px solid var(--vx-border); border-radius: 14px; }
    .tabs::before { content: ''; position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc((100% - 12px) / 2); border-radius: 10px; background: var(--vx-hover); box-shadow: inset 0 0 0 1px var(--vx-border); transition: transform 0.55s var(--spring); }
    .tabs[data-mode='register']::before { transform: translateX(calc(100% + 4px)); }
    .tabs button { position: relative; min-height: 38px; border: 0; border-radius: 10px; background: transparent; color: var(--vx-muted); font: 600 14px Inter, system-ui, sans-serif; cursor: pointer; transition: color 0.35s ease; }
    .tabs button.on { color: var(--vx-text); }

    /* Campo de nombre: se despliega suavemente al crear cuenta */
    .extra { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 0.55s var(--smooth), opacity 0.4s ease; }
    .extra.open { grid-template-rows: 1fr; opacity: 1; }
    .extra > div { min-height: 0; overflow: hidden; }
    .extra .inner { padding: 4px 4px 14px; margin: -4px -4px 0; }
    .meter { display: grid; grid-template-rows: 0fr; margin-top: 0 !important; opacity: 0; transition: grid-template-rows 0.45s var(--smooth), opacity 0.35s ease; }
    .meter.open { grid-template-rows: 1fr; opacity: 1; }
    .meter > div { min-height: 0; overflow: hidden; display: flex; flex-direction: column; gap: 6px; }
    .meter.open > div { padding-top: 14px; }
    .bar { height: 5px; overflow: hidden; border-radius: 99px; background: var(--vx-hover); }
    .bar i { display: block; height: 100%; border-radius: inherit; background: var(--vx-muted); transition: width 0.5s var(--spring), background 0.4s ease; }
    .bar i[data-level='1'] { background: #e5484d; }
    .bar i[data-level='2'] { background: #f5a524; }
    .bar i[data-level='3'] { background: var(--vx-primary); }
    .bar i[data-level='4'] { background: var(--vx-good); }

    label { display: flex; flex-direction: column; gap: 6px; color: var(--vx-muted); font-size: 13px; font-weight: 600; transition: color 0.3s ease; }
    label:focus-within { color: var(--vx-primary); }
    input { width: 100%; box-sizing: border-box; min-height: 46px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover); color: var(--vx-text); font: inherit; transition: border-color 0.3s ease, box-shadow 0.45s var(--smooth), transform 0.45s var(--spring), background 0.3s ease; }
    input:focus { border-color: var(--vx-primary); box-shadow: 0 0 0 4px color-mix(in srgb, var(--vx-primary) 22%, transparent); transform: scale(1.012); outline: none; }
    input[aria-invalid='true'] { border-color: var(--vx-danger, #e5484d); }
    input[aria-invalid='true']:focus { box-shadow: 0 0 0 4px color-mix(in srgb, var(--vx-danger, #e5484d) 22%, transparent); }
    input[data-shake='0'] { animation: shake-a 0.5s var(--smooth); }
    input[data-shake='1'] { animation: shake-b 0.5s var(--smooth); }
    .pass { position: relative; display: block; }
    .pass input { padding-right: 84px; }
    .peek { position: absolute; top: 50%; right: 8px; transform: translateY(-50%); min-height: 30px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: var(--vx-muted); font: 600 12px Inter, system-ui, sans-serif; cursor: pointer; transition: color 0.3s ease, background 0.3s ease; }
    .peek:hover { background: var(--vx-hover); color: var(--vx-text); }
    em { color: var(--vx-danger, #e5484d); font-size: 12px; font-style: normal; font-weight: 500; animation: msg-in 0.45s var(--spring); }
    small { color: var(--vx-muted); font-size: 12px; }
    .error { margin: 0; padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--vx-danger, #e5484d) 14%, transparent); color: var(--vx-danger, #e5484d); font-size: 13px; animation: msg-in 0.5s var(--spring), shake-a 0.5s var(--smooth) 0.1s; }

    .main { position: relative; display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; border: 0; border-radius: 12px; background: linear-gradient(120deg, #2f6bff, #8a4dff, #2f6bff) 0 0 / 200% 100%; color: #fff; font: 700 15px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.45s var(--spring), opacity 0.3s ease, background-position 0.7s var(--smooth); }
    .main:hover:not(:disabled) { transform: translateY(-2px); background-position: 100% 0; }
    .main:disabled, .ghost:disabled, .list button:disabled { opacity: 0.7; cursor: progress; }
    .spin { width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, 0.35); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
    .ghost { min-height: 40px; border: 0; background: transparent; color: var(--vx-muted); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: color 0.3s ease; }
    .ghost:hover:not(:disabled) { color: var(--vx-text); }
    .list { display: flex; flex-direction: column; gap: 8px; }
    .list button { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; padding: 12px 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-text); font: inherit; text-align: left; cursor: pointer; transition: border-color 0.3s ease, transform 0.45s var(--spring); animation: rise 0.6s var(--spring) backwards; }
    .list button:nth-child(2) { animation-delay: 0.06s; }
    .list button:nth-child(3) { animation-delay: 0.12s; }
    .list button:nth-child(n + 4) { animation-delay: 0.18s; }
    .list button:hover:not(:disabled) { border-color: var(--vx-primary); transform: translateX(4px); }

    @keyframes card-in { from { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.94); filter: blur(8px); } }
    @keyframes logo-in { from { opacity: 0; transform: scale(0.7); } }
    .step-out { position: absolute; left: 28px; right: 28px; animation: step-out 0.24s cubic-bezier(0.4, 0, 1, 1) forwards !important; pointer-events: none; }
    .step-out > * { animation: none !important; }
    @keyframes step-out { to { opacity: 0; transform: translate3d(-36px, 0, 0); } }
    @keyframes step-in { from { opacity: 0; transform: translate3d(36px, 0, 0); } }
    @keyframes rise { from { opacity: 0; transform: translate3d(0, 14px, 0); } }
    @keyframes msg-in { from { opacity: 0; transform: translate3d(0, -6px, 0); } }
    @keyframes shake-a { 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(2px); } }
    @keyframes shake-b { 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(2px); } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes drift-a { to { transform: translate3d(14vmax, 10vmax, 0) scale(1.15); } }
    @keyframes drift-b { to { transform: translate3d(-12vmax, -8vmax, 0) scale(1.1); } }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; }
    }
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
  protected readonly leaving = signal(false);
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');
  private readonly injector = inject(Injector);
  protected readonly showPassword = signal(false);
  /** Cambia en cada intento fallido para que el temblor se repita aunque el campo siga mal. */
  private readonly attempts = signal(0);
  protected readonly strength = computed(() => passwordStrength(this.password()));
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

  /** `'0'` o `'1'` alternados: dos animaciones iguales con distinto nombre permiten repetir el temblor. */
  protected shake(field: string): string | null {
    return this.shown(field) ? String(this.attempts() % 2) : null;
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
    return ROLE_LABELS[b.role] ?? b.role;
  }

  protected async submitAuth(): Promise<void> {
    this.submitted.set(true);
    const e = this.errors();
    if (e['email'] || e['password'] || e['fullName']) {
      this.attempts.update((n) => n + 1);
      return;
    }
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
    if (this.errors()['business']) {
      this.attempts.update((n) => n + 1);
      return;
    }
    await this.run(async () => {
      await this.workspace.create(this.businessName().trim());
      await this.enter();
    });
  }

  protected async choose(b: BusinessSummary): Promise<void> {
    await this.run(async () => {
      await this.workspace.select(b.id);
      await this.enter();
    });
  }

  protected async enterDemo(): Promise<void> {
    this.session.enterDemo();
    await this.enter();
  }

  protected async leave(): Promise<void> {
    await firstValueFrom(this.auth.logout()).catch(() => undefined);
    this.workspace.reset();
    this.submitted.set(false);
    this.failure.set(null);
    this.goTo('auth');
  }

  /**
   * Cambia de paso y estira la tarjeta del alto de uno al del otro con rebote, en vez de saltar.
   * (El alto automático no se puede animar con CSS, así que se mide antes y después.)
   */
  private goTo(next: Step): void {
    const card = this.card()?.nativeElement;
    const from = card?.offsetHeight ?? 0;
    this.step.set(next);
    if (!card || typeof card.animate !== 'function') return;
    afterNextRender(
      () => {
        const to = this.finalHeight(card);
        if (!from || Math.abs(to - from) < 2) return;
        card.style.overflow = 'clip';
        const run = card.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 600, easing: 'cubic-bezier(0.34, 1.25, 0.5, 1)' });
        run.onfinish = run.oncancel = () => card.style.removeProperty('overflow');
      },
      { injector: this.injector },
    );
  }

  /** Alto que tendrá la tarjeta con solo el paso nuevo: el que sale ya no cuenta, aunque siga unos instantes en pantalla. */
  private finalHeight(card: HTMLElement): number {
    const style = getComputedStyle(card);
    const current = card.querySelector<HTMLElement>('.step:not(.step-out)');
    const title = card.querySelector<HTMLElement>('h1');
    if (!current || !title) return card.offsetHeight;
    return parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.rowGap || '0') + title.offsetHeight + current.offsetHeight + 2;
  }

  /** La tarjeta se desvanece hacia el panel en lugar de cortarse de golpe. */
  private async enter(): Promise<void> {
    this.leaving.set(true);
    await new Promise((resolve) => setTimeout(resolve, EXIT_MS));
    await this.router.navigateByUrl('/inicio');
  }

  private async resume(): Promise<void> {
    await this.run(async () => this.afterSignIn(await this.workspace.load()));
  }

  private async afterSignIn(next: WorkspaceStep): Promise<void> {
    this.submitted.set(false);
    if (next === 'ready') {
      await this.enter();
    } else {
      this.goTo(next);
    }
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.failure.set(null);
    try {
      await action();
    } catch (error) {
      this.attempts.update((n) => n + 1);
      this.failure.set(error instanceof ApiError ? error.message : 'No pudimos completar la acción. Inténtalo de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }
}
