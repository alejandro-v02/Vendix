import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ASSIGNABLE_ROLES, ROLE_LABELS, Role, canAssignRole } from '../../core/access/access';
import { Access } from '../../core/access/access.service';
import { ApiError } from '../../core/api/api-error';
import { injectPageSize } from '../../core/layout/page-size';
import { ToastService } from '../../core/notifications/toast.service';
import { Invitation, Member, TeamApi, isInvitation } from '../../core/team/team.api';
import { Modal } from '../../shared/modal/modal';
import { Pager } from '../../shared/pager/pager';
import { StatusPill } from '../../shared/status-pill/status-pill';

/** Equipo real del negocio activo: ver, agregar, cambiar de rol y quitar personas. */
@Component({
  selector: 'app-team-live',
  imports: [Modal, Pager, StatusPill],
  template: `
    <header class="vx-intro">
      <h2>Equipo y permisos</h2>
      <app-status-pill tone="good">{{ members().length }} {{ members().length === 1 ? 'persona' : 'personas' }}</app-status-pill>
      <button type="button" class="vx-action" (click)="openAdd()">Agregar persona</button>
    </header>

    @if (loading()) {
      <p class="note" role="status">Cargando el equipo…</p>
    } @else if (loadError()) {
      <p class="note error" role="alert">{{ loadError() }} <button type="button" class="link" (click)="load()">Reintentar</button></p>
    } @else {
      <ul class="members vx-stagger">
        @for (m of visible(); track m.id) {
          <li class="vx-glass">
            <span class="avatar" aria-hidden="true">{{ m.fullName[0] }}</span>
            <span class="who">
              <strong>{{ m.fullName }}@if (m.isYou) { <em>(tú)</em> }</strong>
              <small>{{ m.email }}</small>
            </span>
            @if (canEdit(m)) {
              <select [attr.aria-label]="'Rol de ' + m.fullName" [value]="m.role" [disabled]="busy() === m.id" (change)="changeRole(m, $any($event.target).value)">
                @for (r of assignable(m); track r) { <option [value]="r" [selected]="r === m.role">{{ labels[r] }}</option> }
              </select>
              @if (confirming() === m.id) {
                <button type="button" class="remove sure" [disabled]="busy() === m.id" (click)="remove(m)">Sí, quitar</button>
                <button type="button" class="link" (click)="confirming.set(null)">No</button>
              } @else {
                <button type="button" class="remove" (click)="confirming.set(m.id)">Quitar</button>
              }
            } @else {
              <app-status-pill [tone]="m.role === 'OWNER' ? 'good' : 'neutral'">{{ labels[m.role] }}</app-status-pill>
            }
          </li>
        }
      </ul>
      @if (pages() > 1) { <app-pager [page]="page()" [pages]="pages()" (pageChange)="page.set($event)" /> }

      @if (invitations().length) {
        <section class="pending" aria-label="Invitaciones pendientes">
          <h3>Invitaciones pendientes</h3>
          <ul>
            @for (i of invitations(); track i.id) {
              <li class="vx-glass">
                <span class="who"><strong>{{ i.email }}</strong><small>{{ labels[i.role] }} · {{ expiry(i) }}</small></span>
                <button type="button" class="remove" [disabled]="busy() === i.id" (click)="cancelInvitation(i)">Cancelar</button>
              </li>
            }
          </ul>
        </section>
      }
    }

    <app-modal [(open)]="adding" title="Agregar persona" subtitle="Si aún no tiene cuenta, le enviamos una invitación" icon="users">
      <form novalidate (submit)="$event.preventDefault(); add()">
        <label>Correo de la persona
          <input name="email" type="email" autocomplete="off" placeholder="ana@ejemplo.com" [value]="email()" (input)="email.set($any($event.target).value)" />
        </label>
        <div class="roles" role="radiogroup" aria-label="Rol">
          @for (r of addable(); track r) {
            <button type="button" role="radio" [attr.aria-checked]="role() === r" [class.on]="role() === r" (click)="role.set(r)">{{ labels[r] }}</button>
          }
        </div>
        @if (formError()) { <p class="error" role="alert">{{ formError() }}</p> }
        <button type="submit" class="vx-action" [disabled]="busy() === 'add'">{{ busy() === 'add' ? 'Agregando…' : 'Agregar al equipo' }}</button>
      </form>
    </app-modal>
  `,
  styles: `
    .members { display: flex; flex-direction: column; gap: 10px; margin: 0 0 14px; padding: 0; list-style: none; }
    .members li { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
    .avatar { display: grid; place-items: center; flex: none; width: 42px; height: 42px; border-radius: 14px; background: linear-gradient(135deg, #2f6bff, #8a4dff); color: #fff; font: 800 17px Inter, system-ui, sans-serif; }
    .who { display: flex; flex: 1; flex-direction: column; min-width: 0; }
    .who strong, .who small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .who em { margin-left: 4px; color: var(--vx-muted); font-style: normal; font-weight: 400; }
    small { color: var(--vx-muted); }
    select { min-height: 36px; padding: 0 10px; border: 1px solid var(--vx-border); border-radius: 10px; background: var(--vx-hover); color: var(--vx-text); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; }
    .remove { min-height: 36px; padding: 0 12px; border: 1px solid var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-text); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, color 0.3s ease; }
    .remove:hover { border-color: var(--vx-danger, #e5484d); color: var(--vx-danger, #e5484d); }
    .remove.sure { border-color: var(--vx-danger, #e5484d); background: var(--vx-danger, #e5484d); color: #fff; }
    .pending { margin-top: 18px; }
    .pending h3 { margin: 0 0 10px; color: var(--vx-muted); font-size: 13px; font-weight: 700; }
    .pending ul { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .pending li { display: flex; align-items: center; gap: 12px; padding: 10px 16px; animation: pending-in 0.5s cubic-bezier(0.34, 1.35, 0.5, 1) backwards; }
    @keyframes pending-in { from { opacity: 0; transform: translate3d(0, 10px, 0); } }
    @media (prefers-reduced-motion: reduce) { .pending li { animation: none; } }
    .link { border: 0; background: transparent; color: var(--vx-primary); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; }
    .note { color: var(--vx-muted); text-align: center; }
    .note.error { color: var(--vx-danger, #e5484d); }
    form { display: flex; flex-direction: column; gap: 14px; }
    label { display: flex; flex-direction: column; gap: 6px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    input { min-height: 46px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover); color: var(--vx-text); font: inherit; }
    input:focus { border-color: var(--vx-primary); outline: none; }
    .roles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .roles button { min-height: 38px; border: 1px solid var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-text); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; }
    .roles button.on { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .error { margin: 0; color: var(--vx-danger, #e5484d); font-size: 13px; }
    @media (max-width: 599px) {
      .members li { flex-wrap: wrap; }
      .who { flex-basis: calc(100% - 60px); }
      select { flex: 1; }
    }
  `,
})
export class TeamLive {
  private readonly api = inject(TeamApi);
  private readonly toast = inject(ToastService);
  private readonly access = inject(Access);
  private readonly size = injectPageSize(9);

  protected readonly labels = ROLE_LABELS;
  protected readonly members = signal<Member[]>([]);
  protected readonly invitations = signal<Invitation[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly page = signal(0);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.members().length / this.size())));
  protected readonly visible = computed(() => {
    const start = Math.min(this.page(), this.pages() - 1) * this.size();
    return this.members().slice(start, start + this.size());
  });
  /** Qué fila está en trabajo (o `'add'`) y cuál espera la confirmación de quitar. */
  protected readonly busy = signal<string | null>(null);
  protected readonly confirming = signal<string | null>(null);

  protected readonly adding = signal(false);
  protected readonly email = signal('');
  protected readonly role = signal<Role>('EMPLOYEE');
  protected readonly formError = signal<string | null>(null);
  protected readonly addable = computed(() => ASSIGNABLE_ROLES.filter((r) => canAssignRole(this.access.role(), 'EMPLOYEE', r)));

  constructor() {
    void this.load();
  }

  protected canEdit(m: Member): boolean {
    return !m.isYou && canAssignRole(this.access.role(), m.role, m.role);
  }

  /** Los roles a los que quien gestiona puede llevar a esa persona (incluye el actual). */
  protected assignable(m: Member): Role[] {
    return ASSIGNABLE_ROLES.filter((r) => r === m.role || canAssignRole(this.access.role(), m.role, r));
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const [members, invitations] = await Promise.all([firstValueFrom(this.api.list()), firstValueFrom(this.api.invitations())]);
      this.members.set(members);
      this.invitations.set(invitations);
    } catch (error) {
      this.loadError.set(error instanceof ApiError ? error.message : 'No pudimos cargar el equipo.');
    } finally {
      this.loading.set(false);
    }
  }

  protected openAdd(): void {
    this.email.set('');
    this.role.set(this.addable().includes('EMPLOYEE') ? 'EMPLOYEE' : (this.addable()[0] ?? 'EMPLOYEE'));
    this.formError.set(null);
    this.adding.set(true);
  }

  protected async add(): Promise<void> {
    const email = this.email().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.formError.set('Escribe un correo válido, como nombre@ejemplo.com');
      return;
    }
    this.busy.set('add');
    this.formError.set(null);
    try {
      const result = await firstValueFrom(this.api.add(email, this.role()));
      await this.load(); // la lista vuelve ordenada por rol
      this.adding.set(false);
      this.toast.success(isInvitation(result) ? `Le enviamos una invitación a ${result.email}` : `${result.fullName} ya está en el equipo`);
    } catch (error) {
      this.formError.set(error instanceof ApiError ? error.message : 'No pudimos agregar a esa persona.');
    } finally {
      this.busy.set(null);
    }
  }

  /** Cuánto le queda a una invitación, en palabras. */
  protected expiry(i: Invitation): string {
    const days = Math.max(0, Math.ceil((new Date(i.expiresAt).getTime() - Date.now()) / 86_400_000));
    return days <= 1 ? 'vence hoy o mañana' : `vence en ${days} días`;
  }

  protected async cancelInvitation(i: Invitation): Promise<void> {
    this.busy.set(i.id);
    try {
      await firstValueFrom(this.api.cancelInvitation(i.id));
      this.invitations.update((list) => list.filter((x) => x.id !== i.id));
      this.toast.success(`Invitación a ${i.email} cancelada`);
    } catch (error) {
      this.toast.error(error instanceof ApiError ? error.message : 'No pudimos cancelar la invitación.');
      await this.load();
    } finally {
      this.busy.set(null);
    }
  }

  protected async changeRole(m: Member, role: Role): Promise<void> {
    if (role === m.role) return;
    this.busy.set(m.id);
    try {
      await firstValueFrom(this.api.changeRole(m.id, role));
      this.members.update((list) => list.map((x) => (x.id === m.id ? { ...x, role } : x)));
      this.toast.success(`${m.fullName} ahora es ${ROLE_LABELS[role]}`);
    } catch (error) {
      this.toast.error(error instanceof ApiError ? error.message : 'No pudimos cambiar el rol.');
      await this.load(); // la lista vuelve a lo que dice el servidor
    } finally {
      this.busy.set(null);
    }
  }

  protected async remove(m: Member): Promise<void> {
    this.busy.set(m.id);
    try {
      await firstValueFrom(this.api.remove(m.id));
      this.members.update((list) => list.filter((x) => x.id !== m.id));
      this.confirming.set(null);
      this.toast.success(`${m.fullName} ya no está en el equipo`);
    } catch (error) {
      this.toast.error(error instanceof ApiError ? error.message : 'No pudimos quitar a esa persona.');
      await this.load();
    } finally {
      this.busy.set(null);
    }
  }
}
