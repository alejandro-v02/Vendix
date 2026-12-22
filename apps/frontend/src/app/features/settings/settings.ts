import { Component, effect, inject, signal } from '@angular/core';
import { SearchFocus } from '../../core/search/search-focus';
import { ThemeMode, ThemeService } from '../../core/theme/theme.service';
import { DemoStore } from '../../core/data/demo-store';
import { ToastService } from '../../core/notifications/toast.service';
import { Icon, IconName } from '../../shared/icon/icon';
import { Select } from '../../shared/select/select';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { StorePreview } from './store-preview/store-preview';

type Section = 'negocio' | 'ventas' | 'avisos' | 'apariencia';

/** Ajustes del negocio. Formulario simulado: todavía no guarda en el servidor. */
@Component({
  selector: 'app-settings',
  imports: [Icon, Select, StatusPill, StorePreview],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  protected readonly theme = inject(ThemeService);
  private readonly store = inject(DemoStore);
  private readonly toast = inject(ToastService);
  protected readonly confirmReset = signal(false);

  protected readonly sections: { id: Section; label: string; help: string; icon: IconName; color: string }[] = [
    { id: 'negocio', label: 'Tu negocio', help: 'Nombre, ciudad y catálogo', icon: 'store', color: 'linear-gradient(135deg, #00c6ff, #2f6bff)' },
    { id: 'ventas', label: 'Ventas', help: 'Moneda, IVA y pagos', icon: 'money', color: 'linear-gradient(135deg, #00e0a8, #7cd10a)' },
    { id: 'avisos', label: 'Avisos', help: 'Qué quieres que te contemos', icon: 'shield', color: 'linear-gradient(135deg, #ffb300, #ff5a36)' },
    { id: 'apariencia', label: 'Apariencia', help: 'Tema claro u oscuro', icon: 'star', color: 'linear-gradient(135deg, #ff3d8b, #8a4dff)' },
  ];
  protected readonly section = signal<Section>('negocio');
  protected readonly saved = signal(false);

  protected readonly name = signal('Tienda La Esquina');
  protected readonly slug = signal('la-esquina');
  protected readonly phone = signal('300 123 4567');
  protected readonly kind = signal('Tienda de ropa');
  protected readonly city = signal('Medellín');
  protected readonly currency = signal('Peso colombiano (COP)');
  protected readonly tax = signal('19 %');
  protected readonly payment = signal('Efectivo');
  protected readonly lowStock = signal(4);

  protected readonly kinds = ['Tienda de ropa', 'Minimercado', 'Ferretería', 'Papelería', 'Otro'];
  protected readonly cities = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga'];
  protected readonly currencies = ['Peso colombiano (COP)', 'Dólar (USD)'];
  protected readonly taxes = ['0 %', '5 %', '19 %'];
  protected readonly payments = ['Efectivo', 'Nequi', 'Daviplata', 'Tarjeta'];

  protected readonly options = signal([
    { label: 'Avisar poco stock', help: 'Cuando un producto llegue al mínimo', on: true },
    { label: 'Mostrar catálogo público', help: 'Tus clientes pueden ver los productos', on: true },
    { label: 'Resumen diario por correo', help: 'Ventas y gastos cada noche', on: false },
    { label: 'Pagos vencidos', help: 'Recordarte lo que falta por pagar', on: true },
  ]);

  protected readonly themes: { mode: ThemeMode; label: string }[] = [
    { mode: 'light', label: 'Claro' },
    { mode: 'dark', label: 'Oscuro' },
  ];

  constructor() {
    const found = inject(SearchFocus).found('/configuracion');
    effect(() => {
      const section = this.sections.find((s) => s.label === found());
      if (section) this.section.set(section.id);
    });
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected setOption(index: number, on: boolean): void {
    this.options.update((list) => list.map((o, i) => (i === index ? { ...o, on } : o)));
  }

  protected step(delta: number): void {
    this.lowStock.update((n) => Math.min(50, Math.max(1, n + delta)));
  }

  protected reset(): void {
    this.store.reset();
    this.confirmReset.set(false);
    this.toast.success('Datos de ejemplo restablecidos');
  }

  protected chooseTheme(mode: ThemeMode): void {
    if (this.theme.mode() !== mode) this.theme.toggle();
  }
}
