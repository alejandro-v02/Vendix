import { Component, signal } from '@angular/core';
import { Card } from '../../shared/card/card';
import { StatusPill } from '../../shared/status-pill/status-pill';

import { IncomeChart, Period } from './income-chart/income-chart';

/** Reportes con datos simulados: barras horizontales con degradado y selector de periodo. */
@Component({
  selector: 'app-reports',
  imports: [IncomeChart, Card, StatusPill],
  template: `
    <header class="intro">
      <h2>Reportes</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <div class="tabs" role="group" aria-label="Periodo">
        @for (p of periods; track p) {
          <button type="button" [class.active]="period() === p" [attr.aria-pressed]="period() === p" (click)="period.set(p)">{{ p }}</button>
        }
      </div>
    </header>

    <app-income-chart [period]="period()" />

    <div class="grid vx-stagger">
      @for (block of blocks; track block.title) {
        <app-card [style.--accent]="block.accent" [heading]="block.title" [subtitle]="period()">
          <ul>
            @for (row of block.rows; track row.name) {
              <li>
                <div class="line"><span>{{ row.name }}</span><strong>{{ row.value }}</strong></div>
                <div class="track"><span class="meter" [style.width.%]="row.pct" [style.--a]="block.accent" [style.--b]="block.accent2"></span></div>
              </li>
            }
          </ul>
        </app-card>
      }
    </div>
  `,
  styles: `
    .intro { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .tabs { display: flex; gap: 6px; margin-left: auto; }
    .tabs button { min-height: 38px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-muted); font: 600 13px inherit; cursor: pointer; transition: background 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
    .tabs button.active { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .tabs button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    ul { display: flex; flex-direction: column; gap: 14px; margin: 0; padding: 0; list-style: none; }
    .line { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; font-size: 14px; }
    .line strong { font-variant-numeric: tabular-nums; }
    .track { overflow: hidden; height: 10px; border-radius: 5px; background: var(--vx-hover); }
    .meter { display: block; height: 100%; border-radius: 5px; background: linear-gradient(90deg, var(--a), var(--b)); transform-origin: left; animation: vx-fill 0.9s cubic-bezier(0.3, 1.3, 0.5, 1) 0.25s backwards; }
    @keyframes vx-fill { from { transform: scaleX(0); } }
    @media (prefers-reduced-motion: reduce) { .meter { animation: none; } }

    @media (min-width: 900px) {
      .intro { flex: none; }
      app-income-chart { flex: 1; }
      .grid { flex: none; grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      app-income-chart { margin-bottom: 12px; min-height: 190px; }
      .grid { gap: 12px; }
      ul { gap: 7px; }
      .line { margin-bottom: 3px; font-size: 12px; }
      .track { height: 7px; }
    }
  `,
})
export class Reports {
  protected readonly periods: Period[] = ['Hoy', 'Semana', 'Mes'];
  protected readonly period = signal<Period>('Semana');

  protected readonly blocks = [
    {
      title: 'Productos más vendidos', accent: 'var(--vx-good)', accent2: 'var(--vx-lime)',
      rows: [
        { name: 'Camiseta básica', value: '86 und.', pct: 92 },
        { name: 'Jean slim', value: '54 und.', pct: 64 },
        { name: 'Gorra deportiva', value: '38 und.', pct: 45 },
        { name: 'Medias x3', value: '22 und.', pct: 28 },
      ],
    },
    {
      title: 'Métodos de pago', accent: 'var(--vx-primary)', accent2: 'var(--vx-cyan)',
      rows: [
        { name: 'Efectivo', value: '46 %', pct: 46 },
        { name: 'Nequi', value: '31 %', pct: 31 },
        { name: 'Tarjeta', value: '23 %', pct: 23 },
      ],
    },
    {
      title: 'Ventas por vendedor', accent: 'var(--vx-violet)', accent2: 'var(--vx-pink)',
      rows: [
        { name: 'Marcela Díaz', value: '$ 4.120.000', pct: 88 },
        { name: 'Sebastián Mora', value: '$ 3.040.000', pct: 65 },
        { name: 'Alejandro', value: '$ 980.000', pct: 22 },
      ],
    },
    {
      title: 'Gastos por categoría', accent: 'var(--vx-warn)', accent2: 'var(--vx-bad)',
      rows: [
        { name: 'Arriendo', value: '$ 1.200.000', pct: 78 },
        { name: 'Mercadeo', value: '$ 300.000', pct: 26 },
        { name: 'Servicios', value: '$ 310.000', pct: 27 },
      ],
    },
  ];
}
