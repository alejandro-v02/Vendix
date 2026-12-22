import { IconName } from '../icon/icon';

export type FieldKind = 'text' | 'email' | 'tel' | 'number' | 'money' | 'date' | 'textarea' | 'select' | 'choice' | 'toggle' | 'lines';

export interface FormField {
  /** Clave del valor en el resultado. */
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  /** Dato opcional que se esconde tras "Más datos", para que el formulario quepa sin scroll. */
  more?: boolean;
  /** En `money` y `number`: debe ser mayor que cero. */
  positive?: boolean;
  placeholder?: string;
  /** Texto de ayuda bajo el campo: explica para qué se usa el dato. */
  hint?: string;
  /** En `lines`: deja escribir un producto que todavía no está en el inventario. */
  allowNew?: boolean;
  /** Opciones de `select`, `choice` y `lines` (productos). */
  options?: readonly string[];
  /** Sugerencias de un campo de texto: se puede escribir algo distinto. */
  suggestions?: readonly string[];
  /** Explicación de cada opción de `choice`, por ejemplo qué puede hacer cada rol. */
  optionHints?: Readonly<Record<string, string>>;
  /** Ocupa las dos columnas. */
  wide?: boolean;
  /** Valor inicial. Los `toggle` usan 'si' o 'no'. */
  initial?: string;
}

export interface FormLine {
  /** Marca un producto escrito a mano, que todavía no existe en el inventario. */
  isNew?: boolean;
  product: string;
  qty: number;
  cost: number;
}

export type FormValues = Record<string, string>;

/** Qué pide cada formulario cuando el módulo esté activo. Todavía no guardan: son vista previa. */
export interface FormSpec {
  title: string;
  subtitle: string;
  icon: IconName;
  accent: string;
  submitLabel: string;
  /** Aviso que se muestra al enviar con éxito. */
  success: string;
  fields: readonly FormField[];
  /** Ventana ancha para formularios largos. */
  large?: boolean;
}
