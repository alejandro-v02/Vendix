import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiErrorInterceptor } from '../../../core/api/api-error';
import { SystemStatus } from './system-status';

describe('SystemStatus', () => {
  async function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SystemStatus);
    await fixture.whenStable();
    return { fixture, backend, page: fixture.nativeElement as HTMLElement };
  }

  it('mientras consulta muestra marcadores', async () => {
    const { page } = await setup();
    expect(page.querySelector('app-skeleton')).not.toBeNull();
  });

  it('con la API y la base arriba dice Conectado', async () => {
    const { fixture, backend, page } = await setup();
    backend.expectOne('/api/health').flush({ status: 'ok', database: 'up', time: '' });
    await fixture.whenStable();

    expect(page.querySelector('app-status-pill')?.textContent).toContain('Conectado');
    expect(page.querySelector('app-status-pill')?.getAttribute('data-tone')).toBe('good');
  });

  it('si la base de datos está caída no dice Conectado', async () => {
    const { fixture, backend, page } = await setup();
    backend.expectOne('/api/health').flush({ status: 'ok', database: 'down', time: '' });
    await fixture.whenStable();

    expect(page.querySelector('app-status-pill')?.textContent).toContain('Sin conexión');
  });

  it('sin servidor explica el problema y permite reintentar', async () => {
    const { fixture, backend, page } = await setup();
    backend.expectOne('/api/health').error(new ProgressEvent('error'));
    await fixture.whenStable();

    expect(page.querySelector('.message')?.textContent).toContain('No hay conexión');

    (page.querySelector('.row button') as HTMLButtonElement).click();
    backend.expectOne('/api/health').flush({ status: 'ok', database: 'up', time: '' });
    await fixture.whenStable();

    expect(page.querySelector('app-status-pill')?.textContent).toContain('Conectado');
  });
});
