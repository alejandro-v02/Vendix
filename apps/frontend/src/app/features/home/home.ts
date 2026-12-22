import { Component, computed, inject, signal } from '@angular/core';
import { DemoStore } from '../../core/data/demo-store';
import { Card } from '../../shared/card/card';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { StatCard } from '../../shared/stat-card/stat-card';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { Highlights } from './highlights/highlights';
import { SystemStatus } from './system-status/system-status';

interface Day {
  name: string;
  full: string;
  pct: number;
  total: number;
  sales: number;
  top: string;
}

/** Pantalla de inicio con datos de ejemplo mientras llega el módulo real de reportes. */
@Component({
  selector: 'app-home',
  host: { '(window:scroll)': 'hide()' },
  imports: [Highlights, Card, CopPipe, StatCard, StatusPill, SystemStatus],
  template: `
    <header class="intro">
      <h2>Resumen de hoy</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
    </header>


    <div class="stats vx-stagger">
      @for (stat of stats(); track stat.label) {
        <app-stat-card [style.--accent]="stat.accent" [style.--accent-2]="stat.accent2" [label]="stat.label" [value]="stat.value" [delta]="stat.delta" [tone]="stat.tone" [hint]="stat.hint" [icon]="stat.icon" [progress]="stat.progress" />
      }
    </div>

    <div class="board">
    <div class="panels vx-stagger">
      <app-card style="--accent: var(--vx-cyan)" heading="Ventas de la semana" subtitle="Verde: buen día · Ámbar: regular · Rojo: flojo">
        <div class="bars" role="group" aria-label="Ventas de lunes a domingo">
          @for (day of week; track day.name) {
            <div class="bar" tabindex="0" [attr.aria-label]="day.full + ': ' + day.sales + ' ventas'"
              (mouseenter)="show(day, $event)" (focus)="show(day, $event)"
              (mouseleave)="hide()" (blur)="hide()">
              <span class="fill" [style.height.%]="day.pct" [attr.data-tier]="tier(day.pct)"></span>
              <span class="day">{{ day.name }}</span>
            </div>
          }
        </div>
      </app-card>

      <app-card style="--accent: var(--vx-warn)" heading="Poco stock" subtitle="Reabastece pronto">
        <ul class="low">
          @for (item of low(); track item.name) {
            <li>
              <span>{{ item.name }}</span>
              <app-status-pill [tone]="item.left <= 2 ? 'bad' : 'warn'">{{ item.left === 0 ? 'Agotado' : item.left + ' und.' }}</app-status-pill>
            </li>
          }
        </ul>
        <p class="total">Valor del inventario: <strong>{{ store.inventoryValue() | cop }}</strong></p>
      </app-card>
    </div>

    <app-highlights />
    </div>

    <app-system-status />

    <!-- Fuera de las tarjetas: una tarjeta de vidrio aísla su interior y el blur no vería lo de atrás. -->
    <div class="tip" role="tooltip" [class.show]="visible()" [style.left.px]="pos().x" [style.top.px]="pos().y">
      <span class="tip-day">{{ current().full }}</span>
      <strong>{{ current().total | cop }}</strong>
      <span class="tip-row"><i></i>{{ current().sales }} ventas</span>
      <span class="tip-row"><i></i>Top: {{ current().top }}</span>
    </div>
  `,
  styles: `
    .intro { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin-bottom: 16px; }
    .panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; margin-bottom: 16px; }
    .bars { display: flex; align-items: flex-end; gap: 12px; height: 180px; }
    .bar { position: relative; outline: none; display: flex; flex: 1; flex-direction: column; justify-content: flex-end; align-items: center; gap: 8px; height: 100%; }
    .fill { width: 100%; max-width: 44px; border-radius: 10px 10px 4px 4px; background: linear-gradient(180deg, var(--c1), color-mix(in srgb, var(--c2) 40%, transparent)); }
    .fill { opacity: 0.85; transition: opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1); transform-origin: bottom; animation: vx-bar-grow 0.9s cubic-bezier(0.3, 1.7, 0.5, 1) backwards; animation-delay: calc(0.2s + var(--i, 0) * 0.08s); }
    .fill[data-tier='high'] { --c1: var(--vx-lime); --c2: var(--vx-good); }
    .fill[data-tier='mid'] { --c1: var(--vx-warn); --c2: var(--vx-lime); }
    .fill[data-tier='low'] { --c1: var(--vx-bad); --c2: var(--vx-warn); }
    .bar:nth-child(1) { --i: 0; } .bar:nth-child(2) { --i: 1; } .bar:nth-child(3) { --i: 2; } .bar:nth-child(4) { --i: 3; }
    .bar:nth-child(5) { --i: 4; } .bar:nth-child(6) { --i: 5; } .bar:nth-child(7) { --i: 6; }
    .day { animation: vx-bar-label 0.6s ease backwards; animation-delay: calc(0.4s + var(--i, 0) * 0.08s); }
    .bars:has(.bar:hover) .bar:not(:hover) .fill, .bars:has(.bar:focus-visible) .bar:not(:focus-visible) .fill { opacity: 0.6; }
    @keyframes vx-bar-grow { from { transform: scaleY(0); } }
    @keyframes vx-bar-label { from { opacity: 0; transform: translate3d(0, 6px, 0); } }
    .bar:hover .fill, .bar:focus-visible .fill { opacity: 1; }
    .bar:hover, .bar:focus-visible { z-index: 5; }
    .tip { position: fixed; z-index: 30; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px; width: 172px; padding: 12px 14px; border: 1px solid light-dark(rgb(110 125 160 / 40%), rgb(255 255 255 / 22%)); border-radius: 16px; background: light-dark(rgb(255 255 255 / 30%), rgb(28 28 30 / 30%)); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); pointer-events: none; visibility: hidden; opacity: 0; transform: translate(-50%, calc(-100% - 6px)); transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.22, 0.8, 0.2, 1), visibility 0s 0.35s; }
    .tip.show { visibility: visible; opacity: 1; transform: translate(-50%, calc(-100% - 14px)); transition-delay: 0s; }
    .tip-day { color: var(--vx-muted); font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
    .tip strong { font: 700 19px Inter, system-ui, sans-serif; letter-spacing: -0.02em; }
    .tip-row { display: flex; align-items: center; gap: 7px; color: var(--vx-muted); font-size: 12px; }
    .tip-row i { width: 6px; height: 6px; border-radius: 50%; background: var(--vx-primary); }
    .tip-row:last-child i { background: var(--vx-good); }
    @media (prefers-reduced-motion: reduce) { .tip { transition: none; } .fill, .day { animation: none; } }
    .day { color: var(--vx-muted); font-size: 12px; font-weight: 600; }
    .low { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
    .low li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border: 1px solid transparent; border-radius: 12px; transition: background 0.3s ease, border-color 0.3s ease; }
    .low li:hover { background: color-mix(in srgb, var(--accent) 10%, transparent); border-color: color-mix(in srgb, var(--accent) 35%, transparent); }
    .total { margin: 14px 0 0; color: var(--vx-muted); font-size: 13px; }
    .total strong { color: var(--vx-text); }

    @media (min-width: 900px) {
      .intro { flex: none; margin-bottom: 12px; }
      .stats { flex: none; margin-bottom: 14px; }
      .board { display: grid; flex: 1; min-height: 0; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .panels, app-highlights { display: contents; }
      .panels > :first-child { grid-column: span 5; }
      .panels > :last-child { grid-column: span 3; }
      .bars { flex: 1; height: auto; min-height: 60px; }
      .low { flex: 1; justify-content: space-evenly; min-height: 0; overflow: hidden; }
      .low li { padding: 2px 8px; font-size: 13px; }
      .total { margin-top: 6px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .intro { margin-bottom: 8px; }
      .stats { gap: 10px; margin-bottom: 10px; }
      .board { gap: 10px; }
      .bars { gap: 8px; min-height: 40px; }
      .bar { gap: 4px; }
      .total { display: none; }
      .low li { padding-block: 0; font-size: 12px; }
    }
  `,
})
export class Home {
  protected readonly current = signal<Day>({ name: '', full: '', pct: 0, total: 0, sales: 0, top: '' });
  protected readonly pos = signal({ x: 0, y: 0 });
  protected readonly visible = signal(false);

  /** Coloca el recuadro sobre la barra, sin salirse de la pantalla. */
  /** Coloca el recuadro sobre la barra, sin salirse de la pantalla. */
  protected show(day: Day, event: Event): void {
    const bar = (event.currentTarget as HTMLElement).querySelector('.fill')!.getBoundingClientRect();
    this.current.set(day);
    this.pos.set({
      x: Math.min(Math.max(bar.left + bar.width / 2, 100), window.innerWidth - 100),
      y: Math.max(bar.top, 150),
    });
    this.visible.set(true);
  }

  /** Qué tan buen día fue, según su avance frente al mejor de la semana. */
  protected tier(pct: number): 'high' | 'mid' | 'low' {
    return pct >= 70 ? 'high' : pct >= 45 ? 'mid' : 'low';
  }

  protected hide(): void {
    this.visible.set(false);
  }

  protected readonly store = inject(DemoStore);
  private static readonly DAILY_GOAL = 1_690_000;
  private readonly money = (n: number) => '$ ' + Math.round(n).toLocaleString('es-CO');

  /** Las cifras del día salen del negocio simulado: cada venta que cobras las mueve. */
  protected readonly stats = computed(() => {
    const sold = this.store.salesToday();
    const added = this.store.sales().length;
    const pct = (n: number, goal: number) => Math.min(100, Math.round((n / goal) * 100));
    const profit = 418_500 + Math.round((sold - 1_284_000) * 0.4);
    const spent = 96_000 + this.store.expensesAdded();
    return [
      { label: 'Ventas de hoy', icon: 'money' as const, progress: pct(sold, Home.DAILY_GOAL), hint: pct(sold, Home.DAILY_GOAL) + ' % de la meta diaria', value: this.money(sold), delta: added ? '+' + added + (added === 1 ? ' venta' : ' ventas') : '+12 %', tone: 'good' as const, accent: 'var(--vx-primary)', accent2: 'var(--vx-cyan)' },
      { label: 'Ganancia', icon: 'chart' as const, progress: pct(profit, 650_000), hint: pct(profit, 650_000) + ' % de la meta', value: this.money(profit), delta: '+8 %', tone: 'good' as const, accent: 'var(--vx-good)', accent2: 'var(--vx-lime)' },
      { label: 'Gastos', icon: 'wallet' as const, progress: pct(spent, 300_000), hint: pct(spent, 300_000) + ' % del presupuesto', value: this.money(spent), delta: this.store.expensesAdded() ? 'Nuevo gasto' : '-3 %', tone: 'neutral' as const, accent: 'var(--vx-warn)', accent2: 'var(--vx-bad)' },
      { label: 'Ventas realizadas', icon: 'receipt' as const, progress: pct(this.store.salesCount(), 45), hint: pct(this.store.salesCount(), 45) + ' % de la meta', value: String(this.store.salesCount()), delta: '+' + (5 + added), tone: 'good' as const, accent: 'var(--vx-violet)', accent2: 'var(--vx-pink)' },
    ];
  });

  protected readonly week: Day[] = [
    { name: 'Lun', full: 'Lunes', pct: 48, total: 790000, sales: 21, top: 'Camiseta básica' },
    { name: 'Mar', full: 'Martes', pct: 62, total: 1020000, sales: 27, top: 'Jean slim' },
    { name: 'Mié', full: 'Miércoles', pct: 41, total: 675000, sales: 18, top: 'Gorra deportiva' },
    { name: 'Jue', full: 'Jueves', pct: 75, total: 1235000, sales: 32, top: 'Tenis urbanos' },
    { name: 'Vie', full: 'Viernes', pct: 92, total: 1510000, sales: 41, top: 'Chaqueta' },
    { name: 'Sáb', full: 'Sábado', pct: 100, total: 1640000, sales: 46, top: 'Camiseta básica' },
    { name: 'Dom', full: 'Domingo', pct: 58, total: 955000, sales: 24, top: 'Medias x3' },
  ];

  /** Lo que más urge reponer: agotado y con pocas unidades, lo más escaso primero. */
  protected readonly low = computed(() =>
    this.store.products().filter((p) => p.stock <= 4).sort((x, y) => x.stock - y.stock).slice(0, 4)
      .map((p) => ({ name: p.name + ' · ' + p.variant, left: p.stock })),
  );
}
