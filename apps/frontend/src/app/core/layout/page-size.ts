import { afterNextRender, DestroyRef, ElementRef, inject, Signal, signal } from '@angular/core';

/** Cuántos elementos mostrar por pantalla: 12 en monitores grandes, 9 en portátiles. */
export function injectPageSize(large = 12): Signal<number> {
  const measure = () => (window.innerWidth >= 1500 && window.innerHeight >= 800 ? large : 9);
  const size = signal(measure());
  const onResize = () => size.set(measure());
  window.addEventListener('resize', onResize);
  inject(DestroyRef).onDestroy(() => window.removeEventListener('resize', onResize));
  return size.asReadonly();
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Columnas y filas de una cuadrícula de tarjetas según el espacio libre (12 en una
 * pantalla media). Los números restados son el menú, la barra superior y los encabezados.
 */
export function injectCardGrid(): Signal<{ cols: number; rows: number }> {
  const measure = () => {
    const width = window.innerWidth - 320;
    const height = window.innerHeight - 280;
    // En portátiles las tarjetas van acostadas: caben 4 columnas y 3 filas.
    if (window.innerHeight < 800) return { cols: clamp(Math.floor(width / 250), 3, 4), rows: 3 };
    return { cols: clamp(Math.floor(width / 270), 4, 6), rows: clamp(Math.floor(height / 200), 3, 4) };
  };
  // Al redimensionar solo se avisa si de verdad cambian las columnas o las filas.
  const grid = signal(measure(), { equal: (a, b) => a.cols === b.cols && a.rows === b.rows });
  const onResize = () => grid.set(measure());
  window.addEventListener('resize', onResize);
  inject(DestroyRef).onDestroy(() => window.removeEventListener('resize', onResize));
  return grid.asReadonly();
}

/**
 * Filas que caben en una tabla sin que haga scroll. Mide el área disponible (`area`, que debe
 * llenar el espacio libre de la pantalla) y la altura real de una fila; en móvil usa un número fijo.
 */
export function injectFittedRows(host: ElementRef<HTMLElement>, area = '.scroll', mobileRows = 6): Signal<number> {
  const rows = signal(9);
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const element = host.nativeElement.querySelector<HTMLElement>(area);
    if (!element) return;
    const measure = () => {
      if (window.innerWidth < 900) return rows.set(mobileRows);
      const head = element.querySelector('thead')?.getBoundingClientRect().height ?? 0;
      const row = element.querySelector('tbody tr')?.getBoundingClientRect().height || 44;
      rows.set(clamp(Math.floor((element.clientHeight - head) / row), 3, 20));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    destroyRef.onDestroy(() => observer.disconnect());
    measure();
  });
  return rows.asReadonly();
}

/**
 * Columnas y filas de tarjetas que caben en `area` sin scroll, con tarjetas de al menos
 * `minWidth` × `minHeight`. Así el tamaño de cada tarjeta lo decide la pantalla: ni gigantes
 * en un monitor grande ni diminutas en un portátil. En móvil usa un número fijo.
 */
export function injectFittedGrid(
  host: ElementRef<HTMLElement>,
  area: string,
  size: { minWidth: number; minHeight: number; gap: number; mobile: { cols: number; rows: number } },
): Signal<{ cols: number; rows: number }> {
  const grid = signal(size.mobile, { equal: (a, b) => a.cols === b.cols && a.rows === b.rows });
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const element = host.nativeElement.querySelector<HTMLElement>(area);
    if (!element) return;
    const measure = () => {
      if (window.innerWidth < 900) return grid.set(size.mobile);
      const fit = (space: number, min: number) => Math.floor((space + size.gap) / (min + size.gap));
      grid.set({
        cols: clamp(fit(element.clientWidth, size.minWidth), 2, 6),
        rows: clamp(fit(element.clientHeight, size.minHeight), 2, 8),
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    destroyRef.onDestroy(() => observer.disconnect());
    measure();
  });
  return grid.asReadonly();
}
