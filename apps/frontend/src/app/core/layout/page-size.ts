import { DestroyRef, inject, Signal, signal } from '@angular/core';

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
