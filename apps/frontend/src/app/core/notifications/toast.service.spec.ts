import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  function setup() {
    const open = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined as never);
    return { open, toast: TestBed.inject(ToastService) };
  }

  it('los éxitos usan su estilo y duran poco', () => {
    const { open, toast } = setup();
    toast.success('Producto guardado');
    const [message, , config] = open.mock.calls[0];
    expect(message).toBe('Producto guardado');
    expect(config?.panelClass).toEqual(['vx-toast', 'vx-toast-success']);
    expect(config?.duration).toBe(3500);
  });

  it('los errores duran más que los éxitos', () => {
    const { open, toast } = setup();
    toast.error('No se pudo guardar');
    expect(open.mock.calls[0][2]?.duration).toBeGreaterThan(3500);
  });
});
