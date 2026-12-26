import { Component, effect, inject, signal } from '@angular/core';
import { SearchFocus } from '../../core/search/search-focus';
import { Card } from '../../shared/card/card';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { FormModal } from '../../shared/form-modal/form-modal';
import { INVITE_FORM } from '../../shared/form-modal/forms';
import { DemoStore } from '../../core/data/demo-store';
import { SessionStore } from '../../core/auth/session.store';
import { TeamLive } from './team-live';

/** Equipo. Con cuenta muestra al equipo real del negocio; en modo demostración, datos de ejemplo. */
@Component({
  selector: 'app-team',
  imports: [FormModal, Card, StatusPill, TeamLive],
  template: `
    @if (!demo()) {
      <app-team-live />
    } @else {
    <header class="vx-intro">
      <h2>Equipo y permisos</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <button type="button" class="vx-action" (click)="form.set(true)">Invitar usuario</button>
    </header>

    <div class="split">
      <ul class="members vx-stagger">
        @for (m of members(); track m.name) {
          <li>
            <button type="button" class="vx-glass" [style.--a]="m.a" [style.--b]="m.b" [class.active]="selected() === m" [attr.aria-pressed]="selected() === m" (click)="selected.set(m)">
              <span class="avatar" aria-hidden="true">{{ m.name[0] }}</span>
              <span class="who"><strong>{{ m.name }}</strong><small>{{ m.role }}</small></span>
              <app-status-pill [tone]="m.invited ? 'warn' : m.online ? 'good' : 'neutral'">{{ m.invited ? 'Invitación enviada' : m.online ? 'En línea' : 'Ausente' }}</app-status-pill>
            </button>
          </li>
        }
      </ul>

      <app-card style="--accent: var(--vx-violet)" [heading]="'Permisos de ' + selected().name" [subtitle]="selected().role">
        @for (p of permissions; track p.name; let i = $index) {
          <div class="permission">
            <span>{{ p.name }}</span>
            <span class="dot" [class.on]="selected().level >= p.level">{{ selected().level >= p.level ? 'Permitido' : 'Bloqueado' }}</span>
          </div>
        }
      </app-card>
    </div>
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="invite($event.values)" />
    }
  `,
  styles: `
    .split { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; align-items: start; }
    .members { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .members button { display: flex; align-items: center; gap: 14px; width: 100%; padding: 14px 16px; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .members button:hover { transform: translateX(4px); border-color: var(--a); }
    .members button.active { border-color: var(--a); }
    .members button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .avatar { display: grid; place-items: center; flex: none; width: 46px; height: 46px; border-radius: 16px; background: linear-gradient(135deg, var(--a), var(--b)); color: #fff; font: 800 18px Inter, system-ui, sans-serif; }
    .who { display: flex; flex: 1; flex-direction: column; }
    small { color: var(--vx-muted); }
    .permission { display: flex; justify-content: space-between; gap: 12px; padding: 14px 0; border-bottom: 1px solid var(--vx-border); font-size: 14px; }
    .permission:last-child { border-bottom: 0; }
    .dot { padding: 3px 12px; border-radius: 99px; background: var(--vx-hover); color: var(--vx-muted); font-size: 12px; font-weight: 700; transition: background 0.4s ease, color 0.4s ease; }
    .dot.on { background: linear-gradient(90deg, var(--vx-good), var(--vx-lime)); color: #06281d; }

    @media (min-width: 900px) {
      .vx-intro { flex: none; }
      .split { min-height: 0; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: stretch; }
      .members li, .members button { flex: 1; }
      .members li { display: flex; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .members button { padding-block: 8px; }
      .permission { padding-block: 10px; }
    }
  `,
})
export class Team {
  private readonly store = inject(DemoStore);
  protected readonly demo = inject(SessionStore).demo;
  protected readonly form = signal(false);
  protected readonly spec = INVITE_FORM;
  protected readonly members = this.store.team;

  protected readonly permissions = [
    { name: 'Registrar ventas', level: 1 },
    { name: 'Editar inventario', level: 2 },
    { name: 'Ver reportes y gastos', level: 3 },
    { name: 'Invitar usuarios', level: 3 },
    { name: 'Cambiar el plan', level: 4 },
  ];

  protected readonly selected = signal(this.members()[1]);

  protected invite(values: Record<string, string>): void {
    this.store.invite(values);
    this.selected.set(this.members()[this.members().length - 1]);
  }

  constructor() {
    const found = inject(SearchFocus).found('/usuarios');
    effect(() => {
      const member = this.members().find((m) => m.name === found());
      if (member) this.selected.set(member);
    });
  }
}
