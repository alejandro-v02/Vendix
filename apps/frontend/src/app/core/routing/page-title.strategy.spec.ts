import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PageTitleStrategy } from './page-title.strategy';

@Component({ template: '' })
class Dummy {}

describe('PageTitleStrategy', () => {
  it('publica el título de la ruta y lo pone en la pestaña', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'inventario', title: 'Inventario', component: Dummy }]),
        { provide: TitleStrategy, useExisting: PageTitleStrategy },
      ],
    });
    const strategy = TestBed.inject(PageTitleStrategy);

    await RouterTestingHarness.create('/inventario');

    expect(strategy.pageTitle()).toBe('Inventario');
    expect(document.title).toBe('Inventario · Vendix');
  });
});
