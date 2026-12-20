import { TestBed } from '@angular/core/testing';
import { StatusPill } from './status-pill';

describe('StatusPill', () => {
  it('es neutra por defecto y cambia con el tono', async () => {
    const fixture = TestBed.createComponent(StatusPill);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-tone')).toBe('neutral');

    fixture.componentRef.setInput('tone', 'bad');
    await fixture.whenStable();
    expect(host.getAttribute('data-tone')).toBe('bad');
  });
});
