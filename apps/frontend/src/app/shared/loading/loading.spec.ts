import { TestBed } from '@angular/core/testing';
import { Loading } from './loading';

describe('Loading', () => {
  it('anuncia el estado con role status y su etiqueta', async () => {
    const fixture = TestBed.createComponent(Loading);
    fixture.componentRef.setInput('label', 'Cargando productos…');
    await fixture.whenStable();

    const status = (fixture.nativeElement as HTMLElement).querySelector('[role="status"]')!;
    expect(status.textContent).toContain('Cargando productos…');
  });
});
