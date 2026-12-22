import { CATALOG, CUSTOMERS, EXPENSES, INVENTORY, POS_PRODUCTS, PURCHASES, Purchase, TEAM } from '../data/demo-data';
import { NAV_ITEMS } from '../navigation/nav-items';
import { IconName } from '../../shared/icon/icon';

export interface SearchResult {
  title: string;
  detail: string;
  /** Módulo donde está, tal como aparece en el menú. */
  where: string;
  path: string;
  icon: IconName;
  /** Elemento que se resalta al llegar; los módulos no llevan. */
  key?: string;
}

const module = (path: string) => NAV_ITEMS.find((item) => item.path === path)!;

function entry(path: string, title: string, detail: string, key = title): SearchResult {
  const { label, icon } = module(path);
  return { title, detail, where: label, path, icon, key };
}

export const MODULES: SearchResult[] = NAV_ITEMS.map((item) => ({
  title: item.label,
  detail: 'Ir al módulo',
  where: 'Menú',
  path: item.path,
  icon: item.icon,
}));

/** Lo que se puede buscar: los datos del negocio, ya sean los de ejemplo o los del almacén vivo. */
export interface SearchData {
  inventory: readonly (typeof INVENTORY)[number][];
  customers: readonly (typeof CUSTOMERS)[number][];
  purchases: readonly Purchase[];
  expenses: readonly (typeof EXPENSES)[number][];
  team: readonly (typeof TEAM)[number][];
  catalog: readonly { name: string; category: string; price: string; visible: boolean }[];
}

const SAMPLE: SearchData = { inventory: INVENTORY, customers: CUSTOMERS, purchases: PURCHASES, expenses: EXPENSES, team: TEAM, catalog: CATALOG };

function buildIndex(data: SearchData): SearchResult[] {
  return [
  ...MODULES,
  ...data.inventory.map((p) => entry('/inventario', `${p.name} · ${p.variant}`, `${p.stock} en existencia · $ ${p.price.toLocaleString('es-CO')} · ${p.stock === 0 ? 'Agotado' : p.stock <= 4 ? 'Poco stock' : 'Disponible'}`, `${p.name} ${p.variant}`)),
  ...POS_PRODUCTS.map((p) => entry('/ventas', p.name, `Precio de venta $ ${p.price.toLocaleString('es-CO')}`)),
  ...data.catalog.map((p) => entry('/catalogo', p.name, `${p.category} · ${p.price} · ${p.visible ? 'Visible en la tienda' : 'Agotado'}`)),
  ...data.customers.map((c) => entry('/clientes', c.name, `${c.phone} · ${c.visits} compras · ${c.total} · ${c.tag}`)),
  ...data.purchases.map((o) =>
    entry('/compras', `${o.supplier} · ${o.id}`, `${o.lines.map((l) => `${l.qty} ${l.product.toLowerCase()}`).join(', ')} · $ ${o.total.toLocaleString('es-CO')} · ${o.state} · ${o.date}`, `${o.supplier} ${o.id}`),
  ),
  ...data.expenses.map((m) => entry('/gastos', m.title, `${m.category} · ${m.value} · ${m.state} · ${m.date}`)),
  ...data.team.map((m) => entry('/usuarios', m.name, `${m.role} · ${m.online ? 'En línea' : 'Ausente'}`)),
  ...['Tu negocio', 'Ventas', 'Avisos', 'Apariencia'].map((s) => entry('/configuracion', s, 'Sección de ajustes')),
  ];
}

/** Sin tildes ni mayúsculas, para que «camara» encuentre «Cámara». */
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** El texto de cada entrada se prepara una sola vez, no en cada tecla. */
export type Searchable = { result: SearchResult; title: string; text: string }[];

/** Se prepara una sola vez por cambio de datos, no en cada tecla. */
export function prepare(data: SearchData): Searchable {
  return buildIndex(data).map((result) => ({
    result,
    title: plain(result.title),
    text: plain(`${result.title} ${result.detail} ${result.where}`),
  }));
}

const SEARCHABLE = prepare(SAMPLE);

export function search(query: string, limit = 8, searchable: Searchable = SEARCHABLE): SearchResult[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = (title: string) => (title.startsWith(words[0]) ? 0 : 1);
  return searchable.filter(({ text }) => words.every((word) => text.includes(word)))
    .sort((a, b) => rank(a.title) - rank(b.title))
    .slice(0, limit)
    .map(({ result }) => result);
}
