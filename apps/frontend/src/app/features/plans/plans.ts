import { Component, signal } from '@angular/core';
import { PlanModal, PlanOption } from './plan-modal';
import { StatusPill } from '../../shared/status-pill/status-pill';

/** Planes de suscripción. Precios simulados, pendientes de definir. */
@Component({
  selector: 'app-plans',
  imports: [PlanModal, StatusPill],
  template: `
    <header class="intro">
      <h2>Elige tu plan</h2>
      <app-status-pill>Precios de ejemplo</app-status-pill>
    </header>
    <div class="pitch">
      <h3>Empieza gratis, <em>crece a tu ritmo</em></h3>
      <p>Cambia de plan o cancela cuando quieras. Sin contratos ni costos escondidos.</p>
    </div>
    <div class="grid vx-stagger">
      @for (plan of plans; track plan.name) {
        <article class="vx-glass plan" [style.--a]="plan.accent" [style.--b]="plan.accent2">
          <header>
            <h3>{{ plan.name }}</h3>
            @if (plan.current) { <app-status-pill tone="good">Tu plan</app-status-pill> }
          </header>
          <p class="price"><strong>{{ plan.price }}</strong> / mes</p>
          <ul>@for (f of plan.features; track f) { <li>{{ f }}</li> }</ul>
          <button type="button" [disabled]="plan.current" (click)="choose(plan)">{{ plan.current ? 'Plan actual' : 'Elegir ' + plan.name }}</button>
        </article>
      }
    </div>
    <app-plan-modal [(open)]="open" [plan]="chosen()" />
  `,
  styles: `
    .intro { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .pitch { margin-bottom: 20px; text-align: center; }
    .pitch h3 { margin: 0; font: 800 clamp(22px, 2.4vw, 32px) Inter, system-ui, sans-serif; letter-spacing: -0.02em; }
    .pitch em { background: linear-gradient(120deg, #2f6bff, #8a4dff 60%, #ff3d8b); -webkit-background-clip: text; background-clip: text; color: transparent; font-style: normal; }
    .pitch p { margin: 6px 0 0; color: var(--vx-muted); font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; }
    .plan { display: flex; flex-direction: column; gap: 14px; padding: 24px; border-color: color-mix(in srgb, var(--a) 35%, var(--vx-border)); transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .plan:hover { transform: translateY(-4px); border-color: var(--a); }
    .plan header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    h3 { margin: 0; font-size: 18px; }
    .price { margin: 0; color: var(--vx-muted); }
    .price strong { background: linear-gradient(90deg, var(--a), var(--b)); -webkit-background-clip: text; background-clip: text; color: transparent; font: 800 32px Inter, system-ui, sans-serif; }
    ul { display: flex; flex: 1; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
    li::before { content: '✓'; margin-right: 10px; color: var(--a); font-weight: 800; }
    button { min-height: 46px; border: 0; border-radius: 12px; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; font: 700 14px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s ease; }
    button:active { transform: scale(0.98); }
    button:focus-visible { outline: 2px solid var(--a); outline-offset: 3px; }

    @media (min-width: 900px) {
      .intro { flex: none; }
      .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); width: min(100%, 1000px); margin: 0 auto auto; }
      .pitch { margin-top: auto; }
      .plan { min-height: 0; gap: 18px; padding: 28px; }
      ul { min-height: 120px; }
    }
  `,
})
export class Plans {
  protected readonly open = signal(false);
  protected readonly chosen = signal<PlanOption | undefined>(undefined);

  protected choose(plan: PlanOption): void {
    this.chosen.set(plan);
    this.open.set(true);
  }

  protected readonly plans = [
    { name: 'Inicial', price: '$ 0', current: false, accent: 'var(--vx-good)', accent2: 'var(--vx-cyan)', features: ['1 usuario', '50 productos', 'Punto de venta'] },
    { name: 'Negocio', price: '$ 49.900', current: true, accent: 'var(--vx-primary)', accent2: 'var(--vx-violet)', features: ['5 usuarios', 'Productos ilimitados', 'Reportes y catálogo'] },
    { name: 'Pro', price: '$ 99.900', current: false, accent: 'var(--vx-violet)', accent2: 'var(--vx-pink)', features: ['Usuarios ilimitados', 'Varias sedes', 'Soporte prioritario'] },
  ];
}
