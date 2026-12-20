import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('consulta /api/health', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const backend = TestBed.inject(HttpTestingController);
    let result: unknown;

    TestBed.inject(HealthService).check().subscribe((r) => (result = r));
    const request = backend.expectOne('/api/health');
    expect(request.request.method).toBe('GET');
    request.flush({ status: 'ok', database: 'up', time: '2026-12-20T12:00:00.000Z' });

    expect(result).toMatchObject({ status: 'ok', database: 'up' });
  });
});
