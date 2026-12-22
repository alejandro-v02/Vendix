import { Injectable, computed, effect, signal } from '@angular/core';
import { FormValues } from '../../shared/form-modal/form-types';
import { IconName } from '../../shared/icon/icon';
import {
  CATALOG, CUSTOMERS, Customer, EXPENSES, INVENTORY, POS_PRODUCTS, PURCHASES, Product, TEAM,
} from './demo-data';

export type Expense = (typeof EXPENSES)[number];
export type PurchaseColumn = (typeof PURCHASES)[number];
export type CatalogItem = Omit<(typeof CATALOG)[number], 'icon'> & { icon: IconName };
export type TeamMember = (typeof TEAM)[number] & { invited?: boolean };

export interface SaleLine {
  name: string;
  qty: number;
  price: number;
}

export interface Sale {
  id: string;
  at: Date;
  lines: readonly SaleLine[];
  total: number;
  method: string;
  customer: string;
  /** Anulada: se devolvió el stock y ya no cuenta en las ventas. Queda en el historial. */
  voided?: boolean;
}

const STORAGE_KEY = 'vendix.demo.v1';

export const COUNTER_CUSTOMER = 'Cliente de mostrador';
/** Nombre con el que se guarda una compra hecha sin proveedor fijo. */
export const NO_SUPPLIER = 'Compra sin proveedor';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const GRADIENTS: readonly [string, string][] = [
  ['var(--vx-violet)', 'var(--vx-pink)'], ['var(--vx-primary)', 'var(--vx-cyan)'], ['var(--vx-good)', 'var(--vx-lime)'],
  ['var(--vx-warn)', 'var(--vx-bad)'], ['var(--vx-pink)', 'var(--vx-warn)'], ['var(--vx-cyan)', 'var(--vx-good)'],
];

const money = (value: number): string => `$ ${Math.round(value).toLocaleString('es-CO')}`;
const digits = (text: string): number => Number(text.replace(/\D/g, '')) || 0;
const shortDate = (date: Date): string => `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]}`;
const debtOf = (customer: Customer): number => (customer.tag.startsWith('Debe') ? digits(customer.tag) : 0);
const number = (text: string | undefined): number => Math.max(0, Number(text) || 0);

/**
 * El negocio simulado: todo lo que en la versión real vivirá en la base de datos. Los módulos
 * leen de aquí y las acciones (vender, comprar, registrar…) cambian el estado igual que lo haría
 * la API: una venta descuenta stock, una compra lo repone, fiar deja una deuda al cliente.
 * Se guarda en el navegador (localStorage) para que sobreviva a recargar; `reset()` vuelve a los datos de ejemplo.
 */
@Injectable({ providedIn: 'root' })
export class DemoStore {
  readonly products = signal<Product[]>(INVENTORY.map((p) => ({ ...p })));
  readonly customers = signal<Customer[]>(CUSTOMERS.map((c) => ({ ...c })));
  readonly expenses = signal<Expense[]>([...EXPENSES]);
  readonly purchases = signal<PurchaseColumn[]>(PURCHASES.map((c) => ({ ...c, orders: [...c.orders] })));
  readonly team = signal<TeamMember[]>([...TEAM]);
  readonly catalog = signal<CatalogItem[]>([...CATALOG]);
  readonly sales = signal<Sale[]>([]);

  private orderNumber = 1044;
  private saleNumber = 2001;

  constructor() {
    this.restore();
    effect(() => this.save());
  }

  /** Lo que ya se había vendido hoy antes de empezar la simulación. */
  private static readonly BASE_SALES = 1_284_000;
  private static readonly BASE_COUNT = 37;

  readonly salesToday = computed(() => DemoStore.BASE_SALES + this.valid().reduce((sum, s) => sum + s.total, 0));
  readonly salesCount = computed(() => DemoStore.BASE_COUNT + this.valid().length);
  private readonly valid = computed(() => this.sales().filter((s) => !s.voided));
  /** Clientes que deben, con lo que deben. */
  readonly debtors = computed(() => this.customers().filter((c) => debtOf(c) > 0).map((c) => ({ name: c.name, debt: debtOf(c) })));
  readonly totalDebt = computed(() => this.debtors().reduce((sum, d) => sum + d.debt, 0));
  /** Lo gastado hoy en la simulación, además de lo que ya traían los datos de ejemplo. */
  readonly expensesAdded = computed(() => this.expenses().slice(0, this.expenses().length - EXPENSES.length).reduce((sum, e) => sum + digits(e.value), 0));
  readonly inventoryValue = computed(() => this.products().reduce((sum, p) => sum + p.price * p.stock, 0));
  readonly customerNames = computed(() => [COUNTER_CUSTOMER, ...this.customers().map((c) => c.name)]);

  /** Existencias de un producto de venta (suma de sus variantes); undefined si el inventario no lo lleva. */
  stockOf(name: string): number | undefined {
    const matches = this.matching(name);
    return matches.length ? matches.reduce((sum, p) => sum + p.stock, 0) : undefined;
  }

  addProduct(values: FormValues): void {
    const variant = [values['size'], values['color']].filter(Boolean).join(' · ') || 'Única';
    const product: Product = { name: values['name'].trim(), variant, stock: number(values['stock']), price: number(values['price']) };
    this.products.update((list) => [product, ...list]);
    if (values['publish'] === 'si') this.publish(product.name, money(product.price), values['category']);
  }

  addCustomer(values: FormValues): void {
    const [a, b] = GRADIENTS[this.customers().length % GRADIENTS.length];
    const customer: Customer = { name: values['name'].trim(), phone: values['phone'], total: '$ 0', visits: 0, tag: 'Nuevo', tone: 'neutral', a, b };
    this.customers.update((list) => [customer, ...list]);
  }

  addExpense(values: FormValues): void {
    const date = values['date'] ? new Date(`${values['date']}T12:00:00`) : new Date();
    const expense: Expense = {
      title: values['desc'].trim(), date: shortDate(date), category: values['category'], value: money(number(values['amount'])),
      state: 'Pagado', tone: 'good', color: 'var(--vx-warn)',
    };
    this.expenses.update((list) => [expense, ...list]);
  }

  /** Una compra recibida: entra al tablero y las existencias suben. */
  addPurchase(values: FormValues, lines: readonly { product: string; qty: number; cost: number }[]): void {
    const total = lines.reduce((sum, l) => sum + l.qty * l.cost, 0);
    const items = lines.map((l) => `${l.qty} ${l.product.toLowerCase()}`).join(', ');
    const order = {
      id: `OC-${this.orderNumber++}`, supplier: values['supplier']?.trim() || NO_SUPPLIER, total: money(total), date: shortDate(new Date()),
      items: values['status'] === 'Pendiente de pago' ? `${items} · por pagar` : items,
    };
    this.purchases.update((cols) => cols.map((c) => (c.title === 'Recibidas' ? { ...c, orders: [order, ...c.orders] } : c)));
    for (const line of lines) this.addStock(line.product, line.qty);
  }

  invite(values: FormValues): void {
    const levels: Record<string, { role: string; level: number }> = {
      Administrador: { role: 'Administrador', level: 3 },
      Gerente: { role: 'Encargado', level: 2 },
      Empleado: { role: 'Vendedor', level: 1 },
    };
    const { role, level } = levels[values['role']] ?? levels['Empleado'];
    const [a, b] = GRADIENTS[this.team().length % GRADIENTS.length];
    this.team.update((list) => [...list, { name: values['name'].trim(), role, level, online: false, a, b, invited: true }]);
  }

  publish(name: string, price: string, category?: string): void {
    const existing = this.catalog().find((p) => p.name === name);
    if (existing) {
      this.catalog.update((list) => list.map((p) => (p === existing ? { ...p, visible: true } : p)));
      return;
    }
    const [a, b] = GRADIENTS[this.catalog().length % GRADIENTS.length];
    const icon = POS_PRODUCTS.find((p) => p.name === name)?.icon ?? 'box';
    this.catalog.update((list) => [{ icon, name, price, category: category ?? 'Ropa', visible: true, a, b }, ...list]);
  }

  /** Cobra una venta: descuenta stock, suma a las ventas del día y, si se fía, deja la deuda al cliente. */
  registerSale(lines: readonly SaleLine[], method: string, customer: string): Sale {
    const sale: Sale = {
      id: `V-${this.saleNumber++}`, at: new Date(), lines: lines.map((l) => ({ ...l })),
      total: lines.reduce((sum, l) => sum + l.qty * l.price, 0), method, customer,
    };
    this.sales.update((list) => [sale, ...list]);
    for (const line of lines) this.removeStock(line.name, line.qty);

    if (customer !== COUNTER_CUSTOMER) {
      this.customers.update((list) => list.map((c) => (c.name === customer ? this.afterPurchase(c, sale.total, method === 'Fiado') : c)));
    }
    return sale;
  }

  /** Anula una venta: el stock vuelve, las ventas del día bajan y la deuda del fiado se cancela. */
  voidSale(id: string): boolean {
    const sale = this.sales().find((s) => s.id === id);
    if (!sale || sale.voided) return false;
    this.sales.update((list) => list.map((s) => (s.id === id ? { ...s, voided: true } : s)));
    for (const line of sale.lines) this.addStock(line.name, line.qty);
    if (sale.customer !== COUNTER_CUSTOMER) {
      this.customers.update((list) => list.map((c) => (c.name === sale.customer ? this.afterVoid(c, sale) : c)));
    }
    return true;
  }

  /** Un abono (o el pago total) de un cliente que debe. Devuelve lo que quedó debiendo. */
  payDebt(name: string, amount: number): number {
    let left = 0;
    this.customers.update((list) =>
      list.map((c) => {
        if (c.name !== name) return c;
        left = Math.max(0, debtOf(c) - Math.max(0, amount));
        return left > 0 ? { ...c, tag: `Debe ${money(left)}`, tone: 'warn' as const } : { ...c, tag: 'Al día', tone: 'good' as const };
      }),
    );
    return left;
  }

  /** Vuelve a los datos de ejemplo y borra lo guardado en el navegador. */
  reset(): void {
    this.products.set(INVENTORY.map((p) => ({ ...p })));
    this.customers.set(CUSTOMERS.map((c) => ({ ...c })));
    this.expenses.set([...EXPENSES]);
    this.purchases.set(PURCHASES.map((c) => ({ ...c, orders: [...c.orders] })));
    this.team.set([...TEAM]);
    this.catalog.set([...CATALOG]);
    this.sales.set([]);
    this.orderNumber = 1044;
    this.saleNumber = 2001;
  }

  private afterVoid(customer: Customer, sale: Sale): Customer {
    const next = { ...customer, visits: Math.max(0, customer.visits - 1), total: money(Math.max(0, digits(customer.total) - sale.total)) };
    if (sale.method !== 'Fiado') return next;
    const debt = Math.max(0, debtOf(customer) - sale.total);
    return debt > 0 ? { ...next, tag: `Debe ${money(debt)}` } : { ...next, tag: 'Al día', tone: 'good' as const };
  }

  private save(): void {
    const snapshot = {
      products: this.products(), customers: this.customers(), expenses: this.expenses(), purchases: this.purchases(),
      team: this.team(), catalog: this.catalog(), sales: this.sales(), orderNumber: this.orderNumber, saleNumber: this.saleNumber,
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot)); } catch { /* sin almacenamiento: sigue en memoria */ }
  }

  private restore(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      this.products.set(data.products); this.customers.set(data.customers); this.expenses.set(data.expenses);
      this.purchases.set(data.purchases); this.team.set(data.team); this.catalog.set(data.catalog);
      this.sales.set((data.sales as Sale[]).map((s) => ({ ...s, at: new Date(s.at) })));
      this.orderNumber = data.orderNumber ?? this.orderNumber;
      this.saleNumber = data.saleNumber ?? this.saleNumber;
    } catch {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* nada que limpiar */ }
    }
  }

  private afterPurchase(customer: Customer, total: number, onCredit: boolean): Customer {
    const next = { ...customer, visits: customer.visits + 1, total: money(digits(customer.total) + total) };
    if (onCredit) {
      const debt = (customer.tag.startsWith('Debe') ? digits(customer.tag) : 0) + total;
      return { ...next, tag: `Debe ${money(debt)}`, tone: 'warn' };
    }
    return next;
  }

  /** Variantes del inventario que corresponden a un producto de venta, por nombre. */
  private matching(name: string): Product[] {
    const key = name.toLowerCase();
    return this.products().filter((p) => {
      const own = p.name.toLowerCase();
      return own === key || own.startsWith(key) || key.startsWith(own);
    });
  }

  private removeStock(name: string, qty: number): void {
    let left = qty;
    const targets = new Set(this.matching(name));
    this.products.update((list) =>
      list.map((p) => {
        if (!targets.has(p) || left <= 0 || p.stock === 0) return p;
        const take = Math.min(p.stock, left);
        left -= take;
        return { ...p, stock: p.stock - take };
      }),
    );
  }

  private addStock(name: string, qty: number): void {
    const first = this.matching(name)[0];
    if (!first) return;
    this.products.update((list) => list.map((p) => (p === first ? { ...p, stock: p.stock + qty } : p)));
  }
}
