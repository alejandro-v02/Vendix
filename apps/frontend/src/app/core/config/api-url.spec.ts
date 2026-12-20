import { TestBed } from '@angular/core/testing';
import { API_URL } from './api-url';

describe('API_URL', () => {
  it('apunta a /api por defecto', () => {
    expect(TestBed.inject(API_URL)).toBe('/api');
  });

  it('se puede reemplazar, por ejemplo en producción', () => {
    TestBed.configureTestingModule({ providers: [{ provide: API_URL, useValue: 'https://api.vendix.com.co/api' }] });
    expect(TestBed.inject(API_URL)).toBe('https://api.vendix.com.co/api');
  });
});
