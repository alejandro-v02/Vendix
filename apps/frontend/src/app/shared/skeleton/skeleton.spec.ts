import { TestBed } from '@angular/core/testing';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  it('toma el tamaño pedido y no lo leen los lectores de pantalla', async () => {
    const fixture = TestBed.createComponent(Skeleton);
    fixture.componentRef.setInput('width', '120px');
    fixture.componentRef.setInput('height', '32px');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.style.width).toBe('120px');
    expect(host.style.height).toBe('32px');
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });
});
