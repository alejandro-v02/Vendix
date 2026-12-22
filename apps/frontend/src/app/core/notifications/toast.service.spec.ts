import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOAST_LEAVE_MS, ToastService } from './toast.service';

describe('ToastService', () => {
  let toast: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    toast = TestBed.inject(ToastService);
  });
  afterEach(() => vi.useRealTimers());

  it('muestra el aviso con su tipo y duración', () => {
    toast.success('Producto guardado');
    expect(toast.toasts()).toMatchObject([{ message: 'Producto guardado', kind: 'success', duration: 3500, leaving: false }]);
  });

  it('los errores duran más que los éxitos', () => {
    toast.success('ok');
    toast.error('mal');
    const [ok, bad] = toast.toasts();
    expect(bad.duration).toBeGreaterThan(ok.duration);
  });

  it('se desvanece al cumplirse el tiempo y después se retira', () => {
    toast.info('Hola');
    vi.advanceTimersByTime(4000);
    expect(toast.toasts()[0].leaving).toBe(true);
    vi.advanceTimersByTime(TOAST_LEAVE_MS);
    expect(toast.toasts()).toHaveLength(0);
  });

  it('cerrar a mano usa la misma salida y no vuelve a aparecer', () => {
    toast.success('Hecho');
    const { id } = toast.toasts()[0];
    toast.dismiss(id);
    toast.dismiss(id);
    expect(toast.toasts()[0].leaving).toBe(true);
    vi.advanceTimersByTime(TOAST_LEAVE_MS + 5000);
    expect(toast.toasts()).toHaveLength(0);
  });

  it('solo hay tres a la vez: el más antiguo se despide', () => {
    for (const n of ['a', 'b', 'c', 'd']) toast.info(n);
    expect(toast.toasts().filter((t) => !t.leaving).map((t) => t.message)).toEqual(['b', 'c', 'd']);
  });
});
