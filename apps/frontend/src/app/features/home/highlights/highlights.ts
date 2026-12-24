import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Access } from '../../../core/access/access.service';
import type { Permission } from '../../../core/access/access';
import { Card } from '../../../shared/card/card';
import { Icon, IconName } from '../../../shared/icon/icon';

/** Segunda fila de Inicio, en mosaico: meta, accesos, podio y actividad. Datos simulados. */
@Component({
  selector: 'app-highlights',
  imports: [Card, Icon, RouterLink],
  template: `
    <div class="bento vx-stagger">
      <app-card class="goal" style="--accent: var(--vx-violet)" heading="Meta del mes" subtitle="Faltan 10 días">
        <div class="ring" role="img" aria-label="Meta del mes cumplida al 72 por ciento">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <defs>
              <linearGradient id="vx-ring"><stop offset="0" class="c1" /><stop offset="1" class="c2" /></linearGradient>
            </defs>
            <circle class="base" cx="60" cy="60" r="50" />
            <circle class="value" cx="60" cy="60" r="50" pathLength="100" />
          </svg>
          <div><strong>72 %</strong><small>$ 21,6 M de $ 30 M</small></div>
        </div>
      </app-card>

      <app-card class="quick" heading="Acciones rápidas">
        <nav aria-label="Acciones rápidas">
          @for (a of actions(); track a.label) {
            <a [routerLink]="a.path" [style.--a]="a.a" [style.--b]="a.b">
              <app-icon [name]="a.icon" [size]="24" /><span>{{ a.label }}</span>
            </a>
          }
        </nav>
      </app-card>

      <app-card class="podium" style="--accent: var(--vx-warn)" heading="Más vendidos" subtitle="Esta semana">
        <ol>
          @for (p of top; track p.place) {
            <li [class]="'place' + p.place">
              <span class="emoji" aria-hidden="true"><app-icon [name]="p.icon" size="1em" [stroke]="1.7" /></span>
              <small>{{ p.name }}</small>
              <div class="step"><strong>{{ p.place }}</strong><span>{{ p.units }} und.</span></div>
            </li>
          }
        </ol>
      </app-card>

      <app-card class="feed" style="--accent: var(--vx-cyan)" heading="Actividad reciente">
        <ul>
          @for (e of events; track e.text) {
            <li [style.--a]="e.color"><span>{{ e.text }}</span><small>{{ e.when }}</small></li>
          }
        </ul>
      </app-card>
    </div>
  `,
  styles: `
    .bento { display: grid; grid-template-columns: repeat(12, 1fr); gap: 16px; margin-bottom: 16px; }
    .goal, .podium { grid-column: span 4; }
    .quick { grid-column: span 8; }
    .feed { grid-column: span 8; }
    .goal { grid-row: span 1; }
    @media (max-width: 1100px) { .goal, .quick, .podium, .feed { grid-column: 1 / -1; } }

    .ring { position: relative; display: grid; place-items: center; width: 170px; height: 170px; margin: 0 auto; }
    .ring svg { position: absolute; inset: 0; transform: rotate(-90deg); }
    circle { fill: none; stroke-width: 12; }
    .base { stroke: var(--vx-hover); }
    .value { stroke: url(#vx-ring); stroke-linecap: round; stroke-dasharray: 72 100; animation: vx-ring 1.3s cubic-bezier(0.22, 0.8, 0.2, 1) 0.3s backwards; }
    .c1 { stop-color: var(--vx-violet); }
    .c2 { stop-color: var(--vx-pink); }
    .ring div { display: flex; flex-direction: column; align-items: center; max-width: 62%; text-align: center; }
    .ring small { max-width: 11ch; font-size: 11px; line-height: 1.25; }
    .ring strong { font: 800 30px Inter, system-ui, sans-serif; }
    small { color: var(--vx-muted); font-size: 12px; }

    nav { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; }
    a { display: flex; flex-direction: column; justify-content: space-between; gap: 30px; min-height: 120px; box-sizing: border-box; padding: 16px; border-radius: 18px; background: linear-gradient(135deg, var(--a), var(--b)); color: #fff; font-weight: 700; text-decoration: none; transition: transform 0.4s cubic-bezier(0.34, 1.4, 0.5, 1); }
    a:hover { transform: translateY(-5px); }
    a:active { transform: scale(0.97); }
    a:focus-visible { outline: 2px solid var(--vx-text); outline-offset: 3px; }

    ol { display: grid; grid-template-columns: repeat(3, 1fr); align-items: end; gap: 8px; margin: 0; padding: 0; list-style: none; text-align: center; }
    ol li { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .place1 { order: 2; }
    .place2 { order: 1; }
    .place3 { order: 3; }
    .emoji { display: grid; place-items: center; color: var(--vx-primary); font-size: 30px; }
    .step { display: flex; flex-direction: column; justify-content: center; align-self: stretch; height: 62px; border-radius: 12px 12px 4px 4px; background: linear-gradient(180deg, var(--vx-warn), var(--vx-bad)); color: #fff; font-size: 12px; transform-origin: bottom; animation: vx-step 0.8s cubic-bezier(0.3, 1.7, 0.5, 1) 0.4s backwards; }
    .step strong { font: 800 20px Inter, system-ui, sans-serif; }
    .place1 .step { height: 92px; }
    .place3 .step { height: 48px; }

    ul { margin: 0; padding: 0; list-style: none; }
    ul li { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--vx-border); font-size: 14px; }
    ul li:last-child { border-bottom: 0; }
    ul li::before { content: ''; flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--a); }
    ul li span { flex: 1; }

    @keyframes vx-ring { from { stroke-dasharray: 0 100; } }
    @keyframes vx-step { from { transform: scaleY(0); } }
    @media (prefers-reduced-motion: reduce) { .value, .step { animation: none; } a { transition: none; } }

    @media (min-width: 900px) {
      .bento { display: contents; }
      .goal, .quick, .podium, .feed { grid-column: span 4; min-height: 0; }
      .ring { width: auto; height: auto; flex: 1; min-height: 0; aspect-ratio: 1; }
      .quick nav { flex: 1; min-height: 0; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 8px; }
      a { flex-direction: row; align-items: center; justify-content: flex-start; gap: 10px; min-height: 0; padding: 8px 12px; font-size: 13px; }
      ol { flex: 1; min-height: 0; }
      ul { display: flex; flex: 1; flex-direction: column; justify-content: space-evenly; min-height: 0; overflow: hidden; }
      ul li { padding-block: 2px; font-size: 13px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .ring strong { font-size: 20px; }
      .ring div small { display: none; }
      circle { stroke-width: 14; }
      a { font-size: 12px; border-radius: 12px; }
      .emoji { font-size: 18px; line-height: 1; }
      ol li { gap: 1px; }
      ol li small { font-size: 11px; }
      .step { flex-direction: row; align-items: center; gap: 6px; height: 30px; }
      .place1 .step { height: 42px; }
      .place3 .step { height: 22px; }
      .step strong { font-size: 13px; }
      .step span { font-size: 11px; }
      ul li { font-size: 12px; }
    }
  `,
})
export class Highlights {
  private readonly access = inject(Access);

  private static readonly ACTIONS: { label: string; path: string; icon: IconName; a: string; b: string; permission: Permission }[] = [
    { label: 'Nueva venta', path: '/ventas', icon: 'cart', a: '#2f6bff', b: '#00b4d8', permission: 'sales.charge' },
    { label: 'Agregar producto', path: '/inventario', icon: 'box', a: '#00a878', b: '#6fbf0a', permission: 'inventory.manage' },
    { label: 'Registrar gasto', path: '/gastos', icon: 'wallet', a: '#f08800', b: '#ff4d5e', permission: 'expenses.manage' },
    { label: 'Nuevo cliente', path: '/clientes', icon: 'users', a: '#8a4dff', b: '#ff3d8b', permission: 'customers.manage' },
  ];

  /** Solo los accesos que el rol puede usar. */
  protected readonly actions = computed(() => Highlights.ACTIONS.filter((a) => this.access.can(a.permission)));

  protected readonly top = [
    { place: 1, icon: 'shirt' as const, name: 'Camiseta', units: 86 },
    { place: 2, icon: 'pants' as const, name: 'Jean slim', units: 54 },
    { place: 3, icon: 'cap' as const, name: 'Gorra', units: 38 },
  ];

  protected readonly events = [
    { text: 'Marcela vendió 2 camisetas', when: 'hace 5 min', color: 'var(--vx-good)' },
    { text: 'Laura Gómez pagó $ 120.000', when: 'hace 20 min', color: 'var(--vx-primary)' },
    { text: 'Tenis urbanos quedó agotado', when: 'hace 1 h', color: 'var(--vx-bad)' },
    { text: 'Llegó la compra OC-1042', when: 'ayer', color: 'var(--vx-warn)' },
  ];
}
