import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ROLE_LABELS } from '../../core/access/access';
import { ApiError } from '../../core/api/api-error';
import { InvitationApi } from '../../core/auth/invitation.api';
import { ToastService } from '../../core/notifications/toast.service';
import { AuthApi } from '../../core/auth/auth.api';
import { BusinessSummary } from '../../core/auth/business.api';
import { SessionStore } from '../../core/auth/session.store';
import { Workspace, WorkspaceStep } from '../../core/auth/workspace';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';
import { emailError, nameError, passwordError, passwordStrength } from './login-rules';

/** Lo que dura la salida de la tarjeta antes de abrir el panel. */
const EXIT_MS = 320;

type Step = 'auth' | 'create' | 'choose' | 'forgot';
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
              @if (invitationHint(); as hint) { <p class="hint">{{ hint }}</p> }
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
                <button type="button" class="forgot" [class.open]="mode() === 'login'" [attr.tabindex]="mode() === 'login' ? 0 : -1" (click)="openForgot()">¿Olvidaste tu contraseña?</button>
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
          @case ('forgot') {
            <div class="step" animate.leave="step-out">
              @if (forgotSent()) {
                <div class="done" role="status">
                  <span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                  <strong>Revisa tu correo</strong>
                  <p class="lead">Si hay una cuenta con <b>{{ email().trim() }}</b>, te enviamos un enlace para elegir una contraseña nueva. Vale 60 minutos.</p>
                  <small>¿No llega? Mira en spam o vuelve a pedirlo en un minuto.</small>
                </div>
                <button type="button" class="main" (click)="backToLogin()"><span>Volver a iniciar sesión</span></button>
              } @else {
                <p class="lead">Te enviaremos un enlace para elegir una contraseña nueva</p>
                <form novalidate (submit)="$event.preventDefault(); submitForgot()">
                  <label>Correo de tu cuenta
                    <input name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" [value]="email()" (input)="email.set($any($event.target).value)" [attr.aria-invalid]="shown('email') ? true : null" [attr.data-shake]="shake('email')" />
                    @if (shown('email'); as msg) { <em role="alert">{{ msg }}</em> }
                  </label>
                  @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
                  <button type="submit" class="main" [disabled]="busy()">
                    @if (busy()) { <span class="spin" aria-hidden="true"></span> }
                    <span>{{ busy() ? 'Enviando…' : 'Enviar enlace' }}</span>
                  </button>
                </form>
                <button type="button" class="ghost" [disabled]="busy()" (click)="backToLogin()">Volver</button>
              }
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
  styleUrl: './auth-card.scss',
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
  private readonly invitations = inject(InvitationApi);
  private readonly toast = inject(ToastService);
  /** «Te invitaron a …»: se muestra al llegar desde el enlace de una invitación. */
  protected readonly invitationHint = signal<string | null>(null);
  protected readonly forgotSent = signal(false);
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
    if (inject(ActivatedRoute).snapshot.queryParamMap.get('modo') === 'registro') this.mode.set('register');
    void this.showInvitation();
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
      await this.acceptPendingInvitation();
      await this.afterSignIn(await this.workspace.load());
    });
  }

  protected openForgot(): void {
    this.submitted.set(false);
    this.failure.set(null);
    this.forgotSent.set(false);
    this.goTo('forgot');
  }

  protected backToLogin(): void {
    this.submitted.set(false);
    this.failure.set(null);
    this.goTo('auth');
  }

  protected async submitForgot(): Promise<void> {
    this.submitted.set(true);
    if (this.errors()['email']) {
      this.attempts.update((n) => n + 1);
      return;
    }
    await this.run(async () => {
      await firstValueFrom(this.auth.forgotPassword(this.email().trim()));
      this.submitted.set(false);
      this.forgotSent.set(true);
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

  /** Si se llegó desde una invitación, el correo invitado ya viene escrito. */
  private async showInvitation(): Promise<void> {
    const token = this.invitations.pending();
    if (!token || this.session.signedIn()) return;
    try {
      const preview = await firstValueFrom(this.invitations.preview(token));
      if (!this.email()) this.email.set(preview.email);
      this.invitationHint.set(`${preview.inviterName} te invitó a ${preview.businessName}. Usa el correo ${preview.email}.`);
    } catch {
      this.invitations.forget(); // venció o ya se usó: no se arrastra
    }
  }

  /** Con sesión recién iniciada, acepta la invitación pendiente y deja ese negocio como el activo. */
  private async acceptPendingInvitation(): Promise<void> {
    const token = this.invitations.pending();
    if (!token) return;
    try {
      const { businessId } = await firstValueFrom(this.invitations.accept(token));
      this.session.selectBusiness(businessId);
      this.session.markEmailVerified(); // abrir el enlace desde su buzón confirma el correo
      this.toast.success('Aceptaste la invitación');
    } catch (error) {
      this.toast.error(error instanceof ApiError ? error.message : 'No pudimos aceptar la invitación.');
    } finally {
      this.invitations.forget();
    }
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
