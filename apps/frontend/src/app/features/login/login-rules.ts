/** Reglas del formulario de acceso; repiten las del backend para avisar antes de enviar. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function emailError(email: string): string | null {
  const value = email.trim();
  if (!value) return 'Escribe tu correo';
  if (value.length > 255 || !EMAIL.test(value)) return 'Escribe un correo válido, como nombre@ejemplo.com';
  return null;
}

export function passwordError(password: string, creating: boolean): string | null {
  if (!password) return 'Escribe tu contraseña';
  if (creating && password.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (password.length > 128) return 'La contraseña es demasiado larga (máximo 128 caracteres)';
  return null;
}

export function nameError(name: string, what: string, max: number): string | null {
  const value = name.trim();
  if (value.length < 2) return `${what} debe tener al menos 2 caracteres`;
  if (value.length > max) return `${what} no puede pasar de ${max} caracteres`;
  return null;
}

export interface Strength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
}

const LABELS = ['Muy débil', 'Débil', 'Regular', 'Buena', 'Fuerte'] as const;

/** Medidor orientativo al crear la cuenta: largo, mezcla de letras y números, y símbolos. */
export function passwordStrength(password: string): Strength {
  if (!password) return { score: 0, label: LABELS[0] };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  // Por debajo del mínimo que exige la API nunca pasa de «Débil».
  const capped = password.length < 8 ? Math.min(score, 1) : score;
  const final = (password.length < 8 ? Math.max(capped, 1) : capped) as 0 | 1 | 2 | 3 | 4;
  return { score: final, label: LABELS[final] };
}
