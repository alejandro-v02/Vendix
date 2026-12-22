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
    const stock = store.stockOf('Camiseta básica', true) ?? 0;
    store.addPurchase({ supplier: '   ', status: 'Pagada' }, [{ product: 'Camiseta básica', qty: 5, cost: 20000 }]);
    const order = store.purchases()[0];
    expect(order.supplier).toBe(NO_SUPPLIER);
    expect(order.paid).toBe(order.total);
    expect(store.stockOf('Camiseta básica', true)).toBe(stock + 5);
  });

  it('una compra en camino no mueve el stock hasta recibirla', () => {
    const stock = store.stockOf('Jean slim', true) ?? 0;
    const { id } = store.addPurchase({ supplier: 'Don Pedro', state: 'En camino' }, [{ product: 'Jean slim', qty: 10, cost: 60000 }]);
    expect(store.stockOf('Jean slim', true)).toBe(stock);
    store.advancePurchase(id);
    expect(store.stockOf('Jean slim', true)).toBe(stock + 10);
    // recibirla otra vez no suma de nuevo
    store.advancePurchase(id);
    expect(store.stockOf('Jean slim', true)).toBe(stock + 10);
  });

  it('un producto nuevo en una compra se crea con precio sugerido y costo', () => {
    const { warnings } = store.addPurchase({ supplier: 'Plaza' }, [{ product: 'Bufanda', qty: 6, cost: 10000, isNew: true } as never]);
    const bufanda = store.products().find((p) => p.name === 'Bufanda');
    expect(bufanda).toMatchObject({ stock: 6, price: 13000, cost: 10000 });
    expect(warnings[0]).toContain('Bufanda es nuevo');
  });

  it('avisa si lo comprado cuesta más de lo que se vende', () => {
    const { warnings } = store.addPurchase({ supplier: 'X' }, [{ product: 'Gorra deportiva', qty: 1, cost: 50000 }]);
    expect(warnings.some((w) => w.includes('Gorra deportiva'))).toBe(true);
  });

  it('los pagos al proveedor bajan lo que se debe y no pasan del total', () => {
    const { id } = store.addPurchase({ supplier: 'Don Pedro', status: 'Pendiente de pago' }, [{ product: 'Jean slim', qty: 2, cost: 50000 }]);
    const before = store.totalPayable();
    expect(store.payPurchase(id, 30000)).toBe(70000);
    expect(store.totalPayable()).toBe(before - 30000);
    expect(store.payPurchase(id, 999999)).toBe(0);
    expect(store.payables().some((p) => p.id === id)).toBe(false);
  });

  it('anular una compra recibida devuelve el stock; si ya se vendió, no deja', () => {
    const { id } = store.addPurchase({ supplier: 'X' }, [{ product: 'Medias deportivas', qty: 4, cost: 9000 }]);
    const stock = store.stockOf('Medias deportivas', true) ?? 0;
    store.registerSale([{ name: 'Medias deportivas', qty: stock - 2, price: 24000 }], 'Efectivo', COUNTER_CUSTOMER);
    expect(store.voidPurchase(id).ok).toBe(false);
    store.addPurchase({ supplier: 'X' }, [{ product: 'Medias deportivas', qty: 10, cost: 9000 }]);
    const second = store.purchases()[0].id;
    const now = store.stockOf('Medias deportivas', true) ?? 0;
    expect(store.voidPurchase(second).ok).toBe(true);
    expect(store.stockOf('Medias deportivas', true)).toBe(now - 10);
    expect(store.purchases().find((p) => p.id === second)?.state).toBe('Anulada');
    expect(store.voidPurchase(second).ok).toBe(false);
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
