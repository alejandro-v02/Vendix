import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../../../core/api/api-error';
import { AuthApi } from '../../../core/auth/auth.api';
import { SessionStore } from '../../../core/auth/session.store';
import { ToastService } from '../../../core/notifications/toast.service';
import { Icon } from '../../../shared/icon/icon';

/**
 * Aviso para quien aún no confirmó su correo. No bloquea nada: sirve para que, si olvida la
 * contraseña, el enlace de recuperación llegue a un correo que sí es suyo.
 */
@Component({
  selector: 'app-verify-banner',
  imports: [Icon],
  template: `
    @if (visible()) {
      <div class="banner vx-glass" role="status">
        <span class="text"><strong>Confirma tu correo.</strong> Te enviamos un enlace a {{ email() }}.</span>
        <button type="button" class="send" [disabled]="busy() || sent()" (click)="resend()">
          @if (busy()) { <span class="spin" aria-hidden="true"></span> }
          {{ sent() ? 'Enviado' : busy() ? 'Enviando…' : 'Reenviar enlace' }}
        </button>
        <button type="button" class="close" aria-label="Ocultar aviso" (click)="dismissed.set(true)"><app-icon name="close" [size]="16" /></button>
      </div>
    }
  `,
  styles: `
    :host { display: contents; }
    .banner { display: flex; align-items: center; gap: 12px; padding: 6px 8px 6px 16px; border-radius: 16px; font-size: 13px; animation: drop 0.6s cubic-bezier(0.34, 1.35, 0.5, 1) backwards; }
    .text { flex: 1; min-width: 0; color: var(--vx-muted); }
    .text strong { color: var(--vx-text); }
    .send { display: inline-flex; align-items: center; gap: 8px; min-height: 30px; padding: 0 12px; border: 1px solid var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-text); font: 600 13px Inter, system-ui, sans-serif; white-space: nowrap; cursor: pointer; transition: border-color 0.3s ease; }
    .send:hover:not(:disabled) { border-color: var(--vx-primary); }
    .send:disabled { opacity: 0.7; cursor: default; }
    .close { display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--vx-muted); cursor: pointer; }
    .close:hover { background: var(--vx-hover); color: var(--vx-text); }
    .spin { width: 13px; height: 13px; border: 2px solid var(--vx-border); border-top-color: var(--vx-primary); border-radius: 50%; animation: spin 0.7s linear infinite; }
    @keyframes drop { from { opacity: 0; transform: translate3d(0, -14px, 0) scale(0.97); } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (max-width: 599px) { .banner { flex-wrap: wrap; } .text { flex-basis: 100%; } .send { flex: 1; justify-content: center; } }
    @media (prefers-reduced-motion: reduce) { .banner, .spin { animation: none; } }
  `,
})
export class VerifyBanner {
  private readonly session = inject(SessionStore);
  private readonly auth = inject(AuthApi);
  private readonly toast = inject(ToastService);

  protected readonly dismissed = signal(false);
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly email = computed(() => this.session.user()?.email ?? '');
  /** Solo con cuenta real y solo si la API dijo explícitamente que no está verificado. */
  protected readonly visible = computed(
    () => this.session.signedIn() && !this.session.demo() && this.session.user()?.emailVerified === false && !this.dismissed(),
  );

  protected async resend(): Promise<void> {
    this.busy.set(true);
    try {
      const { sent } = await firstValueFrom(this.auth.resendVerification());
      this.sent.set(true);
      this.toast.success(sent ? 'Te enviamos el enlace de nuevo' : 'Ya te enviamos uno hace un momento: revisa tu correo');
      setTimeout(() => this.sent.set(false), 60_000); // el servidor no reenvía antes de un minuto
    } catch (error) {
      this.toast.error(error instanceof ApiError ? error.message : 'No pudimos reenviar el enlace.');
    } finally {
      this.busy.set(false);
    }
  }
}
