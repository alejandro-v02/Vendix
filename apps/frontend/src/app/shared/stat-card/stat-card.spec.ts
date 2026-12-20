import { TestBed } from '@angular/core/testing';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  async function setup(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(StatCard);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra la cifra, la variación y la nota', async () => {
    const page = await setup({ label: 'Ventas', value: '$ 1.284.500', delta: '+12%', tone: 'good', hint: 'vs. ayer' });
    expect(page.querySelector('.label')?.textContent).toBe('Ventas');
    expect(page.querySelector('.value')?.textContent).toBe('$ 1.284.500');
    expect(page.querySelector('app-status-pill')?.getAttribute('data-tone')).toBe('good');
    expect(page.querySelector('.hint')?.textContent).toBe('vs. ayer');
  });

  it('mientras carga muestra un marcador y oculta la cifra', async () => {
    const page = await setup({ label: 'Ventas', value: '$ 1', loading: true });
    expect(page.querySelector('app-skeleton')).not.toBeNull();
    expect(page.querySelector('.value')).toBeNull();
  });
});
