import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ROLE_LABELS } from '../../core/access/access';
import { ApiError } from '../../core/api/api-error';
import { AuthApi } from '../../core/auth/auth.api';
import { InvitationApi, InvitationPreview } from '../../core/auth/invitation.api';
import { SessionStore } from '../../core/auth/session.store';
import { Workspace } from '../../core/auth/workspace';
import { ToastService } from '../../core/notifications/toast.service';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';

type State = 'loading' | 'invalid' | 'ready';

/** Pantalla a la que lleva el enlace de una invitación: muestra a qué negocio y con qué rol te invitaron. */
@Component({
  selector: 'app-invitation',
  imports: [ThemeToggle],
  template: `
    <div class="bg" aria-hidden="true"><i></i><i></i></div>
    <app-theme-toggle class="theme" />
    <main>
      <div class="card vx-glass">
        <h1>Vendix</h1>
        <div class="step">
          @switch (state()) {
            @case ('loading') {
              <div class="done" role="status">
                <span class="spin big" aria-hidden="true"></span>
                <strong>Abriendo tu invitación…</strong>
              </div>
            }
            @case ('invalid') {
              <div class="done" role="alert">
                <strong>Invitación no disponible</strong>
                <p class="lead">{{ message() }}</p>
              </div>
              <button type="button" class="main" (click)="toApp()"><span>{{ signedIn() ? 'Ir a mi panel' : 'Ir al acceso' }}</span></button>
            }
            @case ('ready') {
              <div class="done">
                <span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 8l9 6 9-6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" /></svg></span>
                <strong>{{ preview()!.inviterName }} te invitó</strong>
                <p class="lead">A trabajar en <b>{{ preview()!.businessName }}</b> como <b>{{ role() }}</b>.</p>
                <small>Invitación para {{ preview()!.email }}</small>
              </div>

              @if (!signedIn()) {
                <button type="button" class="main" (click)="continueAs('registro')"><span>Crear mi cuenta</span></button>
                <button type="button" class="ghost" (click)="continueAs('entrar')">Ya tengo cuenta</button>
              } @else if (sameAccount()) {
                @if (failure()) { <p class="error" role="alert">{{ failure() }}</p> }
                <button type="button" class="main" [disabled]="busy()" (click)="accept()">
                  @if (busy()) { <span class="spin" aria-hidden="true"></span> }
                  <span>{{ busy() ? 'Entrando…' : 'Aceptar invitación' }}</span>
                </button>
              } @else {
                <p class="error" role="alert">Estás con la cuenta {{ currentEmail() }}, pero la invitación es para {{ preview()!.email }}.</p>
                <button type="button" class="main" [disabled]="busy()" (click)="switchAccount()"><span>Cambiar de cuenta</span></button>
              }
            }
          }
        </div>
      </div>
    </main>
  `,
  styleUrl: '../login/auth-card.scss',
  styles: `
    .big { width: 34px; height: 34px; border-width: 3px; border-color: var(--vx-border); border-top-color: var(--vx-primary); }
    .tick svg { stroke-dasharray: none; }
  `,
})
export class Invitation {
  private readonly router = inject(Router);
  private readonly invitations = inject(InvitationApi);
  private readonly auth = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly workspace = inject(Workspace);
  private readonly toast = inject(ToastService);

  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';
  protected readonly state = signal<State>('loading');
  protected readonly preview = signal<InvitationPreview | null>(null);
  protected readonly message = signal('');
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly signedIn = this.session.signedIn;
  protected readonly currentEmail = computed(() => this.session.user()?.email ?? '');
  protected readonly role = computed(() => (this.preview() ? ROLE_LABELS[this.preview()!.role] : ''));
  protected readonly sameAccount = computed(() => this.currentEmail().toLowerCase() === (this.preview()?.email ?? '').toLowerCase());

  constructor() {
    // El token sale de la dirección para que no quede en el historial del navegador.
    if (this.token) void this.router.navigate([], { queryParams: { token: null }, queryParamsHandling: 'merge', replaceUrl: true });
    void this.load();
  }

  private async load(): Promise<void> {
    if (!this.token) {
      this.invalid('El enlace está incompleto. Ábrelo tal como llegó a tu correo.');
      return;
    }
    try {
      this.preview.set(await firstValueFrom(this.invitations.preview(this.token)));
      this.state.set('ready');
    } catch (error) {
      this.invalid(error instanceof ApiError ? error.message : 'No pudimos abrir la invitación. Inténtalo de nuevo.');
    }
  }

  private invalid(message: string): void {
    this.message.set(message);
    this.state.set('invalid');
  }

  /** Sin sesión: se recuerda la invitación y se sigue en el acceso con el correo ya escrito. */
  protected continueAs(mode: 'registro' | 'entrar'): void {
    this.invitations.remember(this.token);
    void this.router.navigate(['/acceso'], { queryParams: { modo: mode } });
  }

  protected async accept(): Promise<void> {
    this.busy.set(true);
    this.failure.set(null);
    try {
      const { businessId } = await firstValueFrom(this.invitations.accept(this.token));
      this.session.markEmailVerified(); // abrir el enlace desde su buzón confirma el correo
      await this.workspace.select(businessId);
      this.toast.success(`Ya eres parte de ${this.preview()!.businessName}`);
      await this.router.navigateByUrl('/inicio');
    } catch (error) {
      this.failure.set(error instanceof ApiError ? error.message : 'No pudimos aceptar la invitación.');
    } finally {
      this.busy.set(false);
    }
  }

  /** La sesión abierta es de otra cuenta: se cierra y se sigue con la invitación pendiente. */
  protected async switchAccount(): Promise<void> {
    this.busy.set(true);
    this.invitations.remember(this.token);
    await firstValueFrom(this.auth.logout()).catch(() => undefined);
    this.workspace.reset();
    await this.router.navigate(['/acceso'], { queryParams: { modo: 'entrar' } });
    this.busy.set(false);
  }

  protected toApp(): void {
    void this.router.navigateByUrl(this.session.signedIn() ? '/inicio' : '/acceso');
  }
}
