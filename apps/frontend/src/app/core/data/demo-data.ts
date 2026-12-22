/** Datos simulados que comparten los módulos y el buscador general. */
import { Tone } from '../../shared/status-pill/status-pill';


export interface Product {
  name: string;
  variant: string;
  stock: number;
  price: number;
  /** Último costo de compra; los productos de ejemplo no lo traen. */
  cost?: number;
}

export const INVENTORY: Product[] = [
  { name: 'Camiseta básica', variant: 'M · Negro', stock: 2, price: 45000 },
  { name: 'Camiseta básica', variant: 'L · Blanco', stock: 18, price: 45000 },
  { name: 'Jean slim', variant: '32 · Azul', stock: 3, price: 129000 },
  { name: 'Jean slim', variant: '34 · Negro', stock: 12, price: 129000 },
  { name: 'Gorra deportiva', variant: 'Única · Gris', stock: 4, price: 39000 },
  { name: 'Tenis urbanos', variant: '40 · Blanco', stock: 0, price: 245000 },
  { name: 'Chaqueta cortaviento', variant: 'M · Verde', stock: 9, price: 189000 },
  { name: 'Medias deportivas', variant: 'Pack x3', stock: 31, price: 24000 },
  { name: 'Camisa de lino', variant: 'M · Beige', stock: 7, price: 99000 },
  { name: 'Camisa de lino', variant: 'L · Azul', stock: 3, price: 99000 },
  { name: 'Short deportivo', variant: 'S · Negro', stock: 22, price: 52000 },
  { name: 'Buso con capota', variant: 'L · Gris', stock: 11, price: 135000 },
  { name: 'Sandalias', variant: '38 · Café', stock: 0, price: 68000 },
  { name: 'Cinturón de cuero', variant: 'Única · Negro', stock: 14, price: 47000 },
  { name: 'Morral urbano', variant: 'Única · Verde', stock: 5, price: 119000 },
  { name: 'Vestido corto', variant: 'S · Rojo', stock: 2, price: 115000 },
];

export const POS_PRODUCTS = [
  { icon: 'shirt' as const, name: 'Camiseta básica', price: 45000, accent: 'var(--vx-primary)' },
  { icon: 'pants' as const, name: 'Jean slim', price: 129000, accent: 'var(--vx-cyan)' },
  { icon: 'cap' as const, name: 'Gorra deportiva', price: 39000, accent: 'var(--vx-warn)' },
  { icon: 'sneaker' as const, name: 'Tenis urbanos', price: 245000, accent: 'var(--vx-pink)' },
  { icon: 'jacket' as const, name: 'Chaqueta', price: 189000, accent: 'var(--vx-good)' },
  { icon: 'socks' as const, name: 'Medias x3', price: 24000, accent: 'var(--vx-violet)' },
  { icon: 'shirt-collar' as const, name: 'Camisa de lino', price: 99000, accent: 'var(--vx-primary)' },
  { icon: 'shorts' as const, name: 'Short deportivo', price: 52000, accent: 'var(--vx-good)' },
  { icon: 'dress' as const, name: 'Vestido corto', price: 115000, accent: 'var(--vx-pink)' },
  { icon: 'sandal' as const, name: 'Sandalias', price: 68000, accent: 'var(--vx-warn)' },
  { icon: 'shoe' as const, name: 'Mocasines', price: 165000, accent: 'var(--vx-violet)' },
  { icon: 'backpack' as const, name: 'Morral urbano', price: 119000, accent: 'var(--vx-cyan)' },
  { icon: 'handbag' as const, name: 'Bolso de mano', price: 140000, accent: 'var(--vx-bad)' },
  { icon: 'sunglasses' as const, name: 'Gafas de sol', price: 75000, accent: 'var(--vx-primary)' },
  { icon: 'glove' as const, name: 'Guantes', price: 32000, accent: 'var(--vx-cyan)' },
  { icon: 'scarf' as const, name: 'Bufanda', price: 42000, accent: 'var(--vx-violet)' },
  { icon: 'sunhat' as const, name: 'Sombrero de playa', price: 56000, accent: 'var(--vx-warn)' },
  { icon: 'boot' as const, name: 'Botas de cuero', price: 279000, accent: 'var(--vx-bad)' },
  { icon: 'wallet' as const, name: 'Monedero', price: 29000, accent: 'var(--vx-pink)' },
  { icon: 'watch' as const, name: 'Reloj casual', price: 159000, accent: 'var(--vx-primary)' },
  { icon: 'blouse' as const, name: 'Blusa estampada', price: 72000, accent: 'var(--vx-pink)' },
  { icon: 'swimsuit' as const, name: 'Vestido de baño', price: 88000, accent: 'var(--vx-cyan)' },
  { icon: 'heel' as const, name: 'Tacones', price: 175000, accent: 'var(--vx-bad)' },
  { icon: 'briefcase' as const, name: 'Maletín', price: 210000, accent: 'var(--vx-violet)' },
  { icon: 'suitcase' as const, name: 'Maleta de viaje', price: 320000, accent: 'var(--vx-good)' },
  { icon: 'umbrella' as const, name: 'Sombrilla', price: 38000, accent: 'var(--vx-primary)' },
  { icon: 'hoodie' as const, name: 'Kimono', price: 95000, accent: 'var(--vx-warn)' },
  { icon: 'boot' as const, name: 'Botas de montaña', price: 260000, accent: 'var(--vx-good)' },
  { icon: 'glasses' as const, name: 'Montura óptica', price: 130000, accent: 'var(--vx-cyan)' },
  { icon: 'necklace' as const, name: 'Collar artesanal', price: 45000, accent: 'var(--vx-violet)' },
  { icon: 'ring' as const, name: 'Anillo de plata', price: 85000, accent: 'var(--vx-primary)' },
  { icon: 'tophat' as const, name: 'Sombrero elegante', price: 99000, accent: 'var(--vx-bad)' },
];

export interface Customer {
  name: string;
  phone: string;
  total: string;
  visits: number;
  tag: string;
  tone: Tone;
  a: string;
  b: string;
}

export const BASE_CUSTOMERS: Customer[] = [
  { name: 'Laura Gómez', phone: '300 123 4567', total: '$ 2.140.000', visits: 18, tag: 'Frecuente', tone: 'good', a: 'var(--vx-violet)', b: 'var(--vx-pink)' },
  { name: 'Andrés Ruiz', phone: '312 987 6543', total: '$ 890.000', visits: 7, tag: 'Debe $ 120.000', tone: 'warn', a: 'var(--vx-warn)', b: 'var(--vx-bad)' },
  { name: 'Camila Torres', phone: '315 555 0199', total: '$ 174.000', visits: 2, tag: 'Nuevo', tone: 'neutral', a: 'var(--vx-primary)', b: 'var(--vx-cyan)' },
  { name: 'Julián Pérez', phone: '301 222 8844', total: '$ 1.320.000', visits: 11, tag: 'Frecuente', tone: 'good', a: 'var(--vx-good)', b: 'var(--vx-lime)' },
  { name: 'Valentina Rojas', phone: '320 444 7711', total: '$ 640.000', visits: 5, tag: 'Frecuente', tone: 'good', a: 'var(--vx-pink)', b: 'var(--vx-warn)' },
  { name: 'Mateo Salazar', phone: '318 700 1122', total: '$ 410.000', visits: 4, tag: 'Frecuente', tone: 'good', a: 'var(--vx-primary)', b: 'var(--vx-violet)' },
  { name: 'Daniela Ríos', phone: '304 660 9090', total: '$ 95.000', visits: 1, tag: 'Nuevo', tone: 'neutral', a: 'var(--vx-cyan)', b: 'var(--vx-good)' },
  { name: 'Felipe Castro', phone: '310 212 3434', total: '$ 1.760.000', visits: 14, tag: 'Frecuente', tone: 'good', a: 'var(--vx-violet)', b: 'var(--vx-primary)' },
  { name: 'Sara Mejía', phone: '322 818 4545', total: '$ 230.000', visits: 3, tag: 'Debe $ 45.000', tone: 'warn', a: 'var(--vx-warn)', b: 'var(--vx-pink)' },
  { name: 'Tomás Herrera', phone: '313 909 2323', total: '$ 525.000', visits: 6, tag: 'Frecuente', tone: 'good', a: 'var(--vx-good)', b: 'var(--vx-cyan)' },
  { name: 'Isabela Cruz', phone: '305 141 6767', total: '$ 80.000', visits: 1, tag: 'Nuevo', tone: 'neutral', a: 'var(--vx-pink)', b: 'var(--vx-violet)' },
  { name: 'Nicolás Vega', phone: '317 252 8989', total: '$ 990.000', visits: 9, tag: 'Frecuente', tone: 'good', a: 'var(--vx-primary)', b: 'var(--vx-good)' },
  { name: 'Manuela Ortiz', phone: '319 404 1212', total: '$ 360.000', visits: 4, tag: 'Frecuente', tone: 'good', a: 'var(--vx-violet)', b: 'var(--vx-pink)' },
  { name: 'Samuel Londoño', phone: '300 515 7878', total: '$ 150.000', visits: 2, tag: 'Frecuente', tone: 'good', a: 'var(--vx-good)', b: 'var(--vx-lime)' },
  { name: 'Gabriela Nieto', phone: '314 626 3030', total: '$ 2.010.000', visits: 16, tag: 'Frecuente', tone: 'good', a: 'var(--vx-warn)', b: 'var(--vx-bad)' },
  { name: 'Martín Cárdenas', phone: '321 737 5656', total: '$ 720.000', visits: 7, tag: 'Frecuente', tone: 'good', a: 'var(--vx-primary)', b: 'var(--vx-cyan)' },
];
const SAMPLE_CUSTOMERS = [
  'Ana Beltrán', 'Carlos Duarte', 'Diana Fajardo', 'Esteban Gil', 'Fernanda Hoyos', 'Hugo Ibáñez',
  'Irene Jiménez', 'Jorge Linares', 'Karen Muñoz', 'Luis Navarro', 'Mónica Ospina', 'Pablo Quintero',
  'Rocío Salas', 'Sergio Trujillo', 'Teresa Urrego', 'Víctor Zapata',
].map((name, i): Customer => ({
  name,
  phone: `3${10 + i} ${200 + i * 37} ${1000 + i * 263}`,
  total: `$ ${(i + 2) * 65}.000`,
  visits: i + 2,
  tag: i % 5 === 0 ? 'Nuevo' : 'Frecuente',
  tone: i % 5 === 0 ? 'neutral' : 'good',
  a: ['var(--vx-violet)', 'var(--vx-warn)', 'var(--vx-primary)', 'var(--vx-good)'][i % 4],
  b: ['var(--vx-pink)', 'var(--vx-bad)', 'var(--vx-cyan)', 'var(--vx-lime)'][i % 4],
}));


export const CUSTOMERS: Customer[] = [...BASE_CUSTOMERS, ...SAMPLE_CUSTOMERS];


export const CATALOG = [
  { icon: 'sneaker' as const, name: 'Tenis urbanos', price: '$ 245.000', category: 'Calzado', visible: false, a: 'var(--vx-pink)', b: 'var(--vx-violet)' },
  { icon: 'pants' as const, name: 'Jean slim', price: '$ 129.000', category: 'Ropa', visible: true, a: 'var(--vx-primary)', b: 'var(--vx-cyan)' },
  { icon: 'shirt' as const, name: 'Camiseta básica', price: '$ 45.000', category: 'Ropa', visible: true, a: 'var(--vx-good)', b: 'var(--vx-lime)' },
  { icon: 'jacket' as const, name: 'Chaqueta', price: '$ 189.000', category: 'Ropa', visible: true, a: 'var(--vx-warn)', b: 'var(--vx-bad)' },
  { icon: 'cap' as const, name: 'Gorra deportiva', price: '$ 39.000', category: 'Accesorios', visible: true, a: 'var(--vx-violet)', b: 'var(--vx-primary)' },
  { icon: 'socks' as const, name: 'Medias x3', price: '$ 24.000', category: 'Accesorios', visible: true, a: 'var(--vx-cyan)', b: 'var(--vx-good)' },
  { icon: 'shirt-collar' as const, name: 'Camisa de lino', price: '$ 99.000', category: 'Ropa', visible: true, a: 'var(--vx-primary)', b: 'var(--vx-violet)' },
  { icon: 'shorts' as const, name: 'Short deportivo', price: '$ 52.000', category: 'Ropa', visible: true, a: 'var(--vx-good)', b: 'var(--vx-cyan)' },
  { icon: 'dress' as const, name: 'Vestido corto', price: '$ 115.000', category: 'Ropa', visible: true, a: 'var(--vx-pink)', b: 'var(--vx-warn)' },
  { icon: 'sandal' as const, name: 'Sandalias', price: '$ 68.000', category: 'Calzado', visible: true, a: 'var(--vx-warn)', b: 'var(--vx-lime)' },
  { icon: 'shoe' as const, name: 'Mocasines', price: '$ 165.000', category: 'Calzado', visible: true, a: 'var(--vx-violet)', b: 'var(--vx-pink)' },
  { icon: 'backpack' as const, name: 'Morral urbano', price: '$ 119.000', category: 'Accesorios', visible: true, a: 'var(--vx-good)', b: 'var(--vx-lime)' },
  { icon: 'handbag' as const, name: 'Bolso de mano', price: '$ 140.000', category: 'Accesorios', visible: true, a: 'var(--vx-bad)', b: 'var(--vx-pink)' },
  { icon: 'sunglasses' as const, name: 'Gafas de sol', price: '$ 75.000', category: 'Accesorios', visible: true, a: 'var(--vx-cyan)', b: 'var(--vx-primary)' },
];

export type PurchaseState = 'Por confirmar' | 'En camino' | 'Recibida' | 'Anulada';

export interface PurchaseLine {
  product: string;
  qty: number;
  cost: number;
}

/** Una orden de compra. Solo las recibidas suben el stock; `paid` es lo que ya se le pagó al proveedor. */
export interface Purchase {
  id: string;
  /** Proveedor o lugar de compra; una compra sin proveedor fijo lleva un nombre genérico. */
  supplier: string;
  lines: PurchaseLine[];
  total: number;
  paid: number;
  state: PurchaseState;
  date: string;
  invoice?: string;
  note?: string;
}

export const PURCHASES: Purchase[] = [
  { id: 'OC-1043', supplier: 'Medias Norte', lines: [{ product: 'Medias deportivas', qty: 60, cost: 9000 }], total: 540000, paid: 0, state: 'Por confirmar', date: '21 dic' },
  { id: 'OC-1041', supplier: 'Calzado Andino', lines: [{ product: 'Tenis urbanos', qty: 24, cost: 100000 }], total: 2400000, paid: 1200000, state: 'En camino', date: '18 dic' },
  { id: 'OC-1038', supplier: 'Gorras del Sur', lines: [{ product: 'Gorra deportiva', qty: 40, cost: 18000 }], total: 720000, paid: 720000, state: 'En camino', date: '11 dic' },
  { id: 'OC-1042', supplier: 'Textiles del Valle', lines: [{ product: 'Camiseta básica', qty: 80, cost: 23125 }], total: 1850000, paid: 1000000, state: 'Recibida', date: '20 dic' },
  { id: 'OC-1040', supplier: 'Accesorios Luna', lines: [{ product: 'Cinturón de cuero', qty: 35, cost: 17714 }], total: 620000, paid: 620000, state: 'Recibida', date: '15 dic' },
];

export const EXPENSES: { title: string; date: string; category: string; value: string; state: string; tone: Tone; color: string }[] = [
  { title: 'Publicidad en redes', date: '14 dic', category: 'Mercadeo', value: '$ 300.000', state: 'Vencido', tone: 'bad', color: 'var(--vx-pink)' },
  { title: 'Internet', date: '10 dic', category: 'Servicios', value: '$ 96.000', state: 'Pendiente', tone: 'warn', color: 'var(--vx-primary)' },
  { title: 'Energía', date: '05 dic', category: 'Servicios', value: '$ 214.000', state: 'Pagado', tone: 'good', color: 'var(--vx-primary)' },
  { title: 'Arriendo del local', date: '01 dic', category: 'Fijo', value: '$ 1.200.000', state: 'Pagado', tone: 'good', color: 'var(--vx-warn)' },
];

export const TEAM = [
  { name: 'Alejandro', role: 'Dueño', level: 4, online: true, a: 'var(--vx-primary)', b: 'var(--vx-cyan)' },
  { name: 'Marcela Díaz', role: 'Administradora', level: 3, online: true, a: 'var(--vx-violet)', b: 'var(--vx-pink)' },
  { name: 'Sebastián Mora', role: 'Encargado', level: 2, online: false, a: 'var(--vx-warn)', b: 'var(--vx-bad)' },
  { name: 'Paola Niño', role: 'Vendedora', level: 1, online: false, a: 'var(--vx-good)', b: 'var(--vx-lime)' },
];
