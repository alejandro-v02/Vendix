import { INVENTORY } from '../../core/data/demo-data';
import { FormSpec } from './form-types';

const PRODUCT_NAMES = [...new Set(INVENTORY.map((p) => p.name))];
const SUPPLIERS = ['Textiles del Norte', 'Calzado Andino', 'Distribuidora Moda Sur', 'Accesorios Express'];

export const PRODUCT_FORM: FormSpec = {
  large: true,
  title: 'Nuevo producto',
  subtitle: 'Se agrega al inventario y queda listo para vender.',
  icon: 'box',
  accent: 'var(--vx-primary)',
  submitLabel: 'Guardar producto',
  success: 'Producto guardado',
  fields: [
    { key: 'name', label: 'Nombre del producto', kind: 'text', required: true, placeholder: 'Ej. Camiseta básica' },
    { key: 'category', label: 'Categoría', kind: 'select', options: ['Ropa', 'Calzado', 'Accesorios'], required: true },
    { key: 'sku', label: 'Código de barras o SKU', kind: 'text', placeholder: 'Escanéalo o escríbelo', hint: 'Con él, el lector del punto de venta encuentra el producto.' },
    { key: 'size', label: 'Talla', kind: 'text', placeholder: 'M, 32, Única…' },
    { key: 'color', label: 'Color', kind: 'text', placeholder: 'Negro, Azul…' },
    { key: 'price', label: 'Precio de venta', kind: 'money', required: true },
    { key: 'cost', label: 'Costo de compra', kind: 'money', hint: 'Con el costo calculamos tu ganancia en los reportes.' },
    { key: 'stock', label: 'Stock inicial', kind: 'number', required: true, placeholder: '0' },
    { key: 'min', label: 'Avisar cuando queden', kind: 'number', initial: '4', hint: 'Unidades mínimas antes de la alerta de poco stock.' },
    { key: 'supplier', label: 'Proveedor', kind: 'select', options: SUPPLIERS },
    { key: 'publish', label: 'Publicar en el catálogo en línea', kind: 'toggle', hint: 'Tus clientes lo verán en la tienda pública.' },
  ],
};

export const CATALOG_FORM: FormSpec = {
  title: 'Publicar producto',
  subtitle: 'Elige qué producto del inventario aparece en tu tienda pública.',
  icon: 'store',
  accent: 'var(--vx-violet)',
  submitLabel: 'Publicar',
  success: 'Producto publicado',
  fields: [
    { key: 'product', label: 'Producto del inventario', kind: 'select', options: PRODUCT_NAMES, required: true, wide: true },
    { key: 'price', label: 'Precio público', kind: 'money', required: true, hint: 'Puede ser distinto al del punto de venta.' },
    { key: 'category', label: 'Categoría', kind: 'select', options: ['Ropa', 'Calzado', 'Accesorios'] },
    { key: 'description', label: 'Descripción para tus clientes', kind: 'textarea', placeholder: 'Material, cuidados, tallas disponibles…' },
    { key: 'photo', label: 'Foto del producto', kind: 'text', placeholder: 'Pega un enlace o sube una imagen', wide: true, hint: 'Más adelante podrás arrastrar la foto desde tu equipo.' },
    { key: 'hide', label: 'Ocultar cuando se agote', kind: 'toggle', initial: 'si', hint: 'Así nadie pide algo que no tienes.' },
  ],
};

export const CUSTOMER_FORM: FormSpec = {
  large: true,
  title: 'Nuevo cliente',
  subtitle: 'Guarda sus datos para vender más rápido y llevar sus compras.',
  icon: 'users',
  accent: 'var(--vx-cyan)',
  submitLabel: 'Guardar cliente',
  success: 'Cliente guardado',
  fields: [
    { key: 'name', label: 'Nombre completo', kind: 'text', required: true, wide: true, placeholder: 'Ej. Laura Martínez' },
    { key: 'docType', label: 'Tipo de documento', kind: 'select', options: ['Cédula (CC)', 'NIT', 'Cédula de extranjería', 'Pasaporte'] },
    { key: 'doc', label: 'Número de documento', kind: 'text', hint: 'Lo necesitas si el cliente pide factura a su nombre.' },
    { key: 'phone', label: 'Celular o WhatsApp', kind: 'tel', required: true, placeholder: '300 123 4567', hint: 'Por aquí le enviamos recibos y promociones.' },
    { key: 'email', label: 'Correo electrónico', kind: 'email', placeholder: 'laura@correo.com' },
    { key: 'city', label: 'Ciudad', kind: 'text', placeholder: 'Bogotá' },
    { key: 'credit', label: 'Cupo de crédito (fiado)', kind: 'money', hint: 'Cuánto puede deberte como máximo. Déjalo en 0 si no fías.' },
    { key: 'notes', label: 'Notas', kind: 'textarea', placeholder: 'Tallas favoritas, cumpleaños, cómo prefiere pagar…' },
    { key: 'promos', label: 'Acepta recibir promociones', kind: 'toggle', initial: 'si', hint: 'Por WhatsApp o correo, solo si él lo autoriza.' },
  ],
};

export const EXPENSE_FORM: FormSpec = {
  large: true,
  title: 'Registrar gasto',
  subtitle: 'Anota lo que sale del negocio para conocer tu ganancia real.',
  icon: 'wallet',
  accent: 'var(--vx-warn)',
  submitLabel: 'Registrar gasto',
  success: 'Gasto registrado',
  fields: [
    { key: 'desc', label: 'Descripción', kind: 'text', required: true, wide: true, placeholder: 'Ej. Arriendo del local de diciembre' },
    { key: 'category', label: 'Categoría', kind: 'select', required: true, options: ['Arriendo', 'Servicios públicos', 'Nómina', 'Transporte', 'Publicidad', 'Impuestos', 'Mantenimiento', 'Otros'] },
    { key: 'amount', label: 'Valor', kind: 'money', required: true },
    { key: 'date', label: 'Fecha', kind: 'date', required: true },
    { key: 'payee', label: 'Pagado a', kind: 'text', placeholder: 'Proveedor o persona' },
    { key: 'method', label: 'Cómo se pagó', kind: 'choice', options: ['Efectivo', 'Tarjeta', 'Transferencia'] },
    { key: 'receipt', label: 'Comprobante', kind: 'text', wide: true, placeholder: 'Adjunta la foto de la factura o el recibo', hint: 'Te sirve de respaldo para tu contador.' },
    { key: 'repeat', label: 'Se repite cada mes', kind: 'toggle', hint: 'Lo registramos solo cada mes, como el arriendo.' },
  ],
};

export const PURCHASE_FORM: FormSpec = {
  large: true,
  title: 'Nueva compra',
  subtitle: 'Registra lo que compraste, a un proveedor o en cualquier lado; el stock sube al guardar.',
  icon: 'truck',
  accent: 'var(--vx-good)',
  submitLabel: 'Registrar compra',
  success: 'Compra registrada',
  fields: [
    { key: 'supplier', label: 'Proveedor o lugar', kind: 'text', suggestions: SUPPLIERS, placeholder: 'Ej. Plaza, Don Pedro, Almacén Central', hint: 'Opcional: si no tienes proveedor fijo, déjalo vacío y queda como compra sin proveedor.' },
    { key: 'date', label: 'Fecha de la compra', kind: 'date', required: true },
    { key: 'state', label: 'Estado de la orden', kind: 'choice', options: ['Recibida', 'En camino', 'Por confirmar'], initial: 'Recibida', optionHints: { Recibida: 'La mercancía ya está contigo: el stock sube ahora.', 'En camino': 'El stock sube cuando marques la orden como recibida.', 'Por confirmar': 'Todavía no está pedida en firme; no mueve el stock.' } },
    { key: 'invoice', label: 'N.º de factura del proveedor', kind: 'text', placeholder: 'FV-0001', more: true },
    { key: 'method', label: 'Cómo se pagó', kind: 'select', options: ['Efectivo', 'Transferencia', 'Tarjeta'], more: true },
    { key: 'items', label: 'Productos comprados', kind: 'lines', required: true, options: PRODUCT_NAMES, allowNew: true, wide: true },
    { key: 'status', label: 'Estado del pago', kind: 'choice', options: ['Pagada', 'Pendiente de pago'], optionHints: { 'Pendiente de pago': 'Quedará en "Por pagar" y podrás registrar pagos parciales después.' } },
    { key: 'notes', label: 'Notas', kind: 'text', placeholder: 'Condiciones, fecha de entrega…', more: true },
  ],
};

export const INVITE_FORM: FormSpec = {
  title: 'Invitar usuario',
  subtitle: 'Le llegará un correo para crear su contraseña y entrar a tu negocio.',
  icon: 'users',
  accent: 'var(--vx-pink)',
  submitLabel: 'Enviar invitación',
  success: 'Invitación enviada',
  fields: [
    { key: 'name', label: 'Nombre', kind: 'text', required: true, placeholder: 'Ej. Camila Rojas' },
    { key: 'email', label: 'Correo electrónico', kind: 'email', required: true, placeholder: 'camila@correo.com' },
    {
      key: 'role',
      label: 'Rol',
      kind: 'choice',
      required: true,
      wide: true,
      options: ['Administrador', 'Gerente', 'Empleado'],
      initial: 'Empleado',
      optionHints: {
        Administrador: 'Ve y cambia casi todo, incluidos usuarios, reportes y configuración. No puede borrar el negocio.',
        Gerente: 'Maneja inventario, compras, gastos y reportes. No gestiona usuarios ni el plan.',
        Empleado: 'Vende en el punto de venta y consulta el inventario. No ve costos ni ganancias.',
      },
    },
    { key: 'message', label: 'Mensaje (opcional)', kind: 'textarea', placeholder: 'Hola Camila, te agrego para que atiendas el mostrador…' },
  ],
};

/** Clientes frecuentes para el selector del cobro. */
export const CHECKOUT_CUSTOMERS = ['Cliente de mostrador', 'Laura Martínez', 'Andrés Gómez', 'Camila Rojas'] as const;
