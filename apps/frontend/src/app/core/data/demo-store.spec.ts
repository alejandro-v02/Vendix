import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { COUNTER_CUSTOMER, DemoStore, NO_SUPPLIER } from './demo-store';

describe('DemoStore', () => {
  let store: DemoStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    store = TestBed.inject(DemoStore);
    store.reset();
  });

  it('una compra sin proveedor se registra con un nombre claro y sube el stock', () => {
    const stock = store.stockOf('Camiseta básica') ?? 0;
    store.addPurchase({ supplier: '   ', status: 'Pagada' }, [{ product: 'Camiseta básica', qty: 5, cost: 20000 }]);
    const received = store.purchases().find((c) => c.title === 'Recibidas')!;
    expect(received.orders[0].supplier).toBe(NO_SUPPLIER);
    expect(store.stockOf('Camiseta básica')).toBe(stock + 5);
  });

  it('una venta descuenta el stock y suma a las ventas del día', () => {
    const before = store.salesToday();
    const stock = store.stockOf('Camiseta básica') ?? 0;
    store.registerSale([{ name: 'Camiseta básica', qty: 1, price: 38000 }], 'Efectivo', COUNTER_CUSTOMER);
    expect(store.stockOf('Camiseta básica')).toBe(stock - 1);
    expect(store.salesToday()).toBe(before + 38000);
  });

  it('anular una venta devuelve el stock y resta de las ventas', () => {
    const before = store.salesToday();
    const stock = store.stockOf('Camiseta básica') ?? 0;
    const sale = store.registerSale([{ name: 'Camiseta básica', qty: 1, price: 38000 }], 'Efectivo', COUNTER_CUSTOMER);
    expect(store.voidSale(sale.id)).toBe(true);
    expect(store.stockOf('Camiseta básica')).toBe(stock);
    expect(store.salesToday()).toBe(before);
    expect(store.voidSale(sale.id)).toBe(false);
  });

  it('fiar deja deuda y anular la cancela', () => {
    const debt = store.totalDebt();
    const sale = store.registerSale([{ name: 'Camiseta básica', qty: 1, price: 38000 }], 'Fiado', 'Laura Gómez');
    expect(store.totalDebt()).toBe(debt + 38000);
    store.voidSale(sale.id);
    expect(store.totalDebt()).toBe(debt);
  });

  it('un abono baja la deuda y el pago total deja al cliente al día', () => {
    const { name, debt } = store.debtors()[0];
    expect(store.payDebt(name, 20000)).toBe(debt - 20000);
    expect(store.payDebt(name, 10_000_000)).toBe(0);
    expect(store.customers().find((c) => c.name === name)?.tag).toBe('Al día');
    expect(store.debtors().some((d) => d.name === name)).toBe(false);
  });

  it('reset vuelve a los datos de ejemplo', () => {
    store.registerSale([{ name: 'Camiseta básica', qty: 1, price: 38000 }], 'Efectivo', COUNTER_CUSTOMER);
    store.reset();
    expect(store.sales()).toHaveLength(0);
  });
});
