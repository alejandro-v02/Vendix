import { describe, expect, it } from 'vitest';
import { emailError, nameError, passwordError, passwordStrength } from './login-rules';

describe('reglas del acceso', () => {
  it('pide un correo y rechaza los mal escritos', () => {
    expect(emailError('')).toBe('Escribe tu correo');
    expect(emailError('   ')).toBe('Escribe tu correo');
    expect(emailError('ana@')).toContain('correo válido');
    expect(emailError('ana@ejemplo')).toContain('correo válido');
    expect(emailError('a na@ejemplo.com')).toContain('correo válido');
    expect(emailError(' ana@ejemplo.com ')).toBeNull();
  });

  it('al crear la cuenta la contraseña pide 8 caracteres, al entrar no', () => {
    expect(passwordError('corta', true)).toContain('8 caracteres');
    expect(passwordError('corta', false)).toBeNull();
    expect(passwordError('', false)).toBe('Escribe tu contraseña');
    expect(passwordError('x'.repeat(129), false)).toContain('128');
    expect(passwordError('x'.repeat(8), true)).toBeNull();
  });

  it('los nombres ignoran espacios sobrantes y tienen tope', () => {
    expect(nameError(' a ', 'El nombre', 120)).toContain('al menos 2');
    expect(nameError('x'.repeat(121), 'El nombre', 120)).toContain('120');
    expect(nameError('Ana', 'El nombre', 120)).toBeNull();
  });
});

describe('medidor de contraseña', () => {
  it('una contraseña corta es débil aunque tenga de todo', () => {
    expect(passwordStrength('Ab1!').score).toBe(1);
  });

  it('sube con el largo, la mezcla y los símbolos', () => {
    expect(passwordStrength('abcdefgh').score).toBe(1);
    expect(passwordStrength('Abcdefg1').score).toBe(2);
    expect(passwordStrength('Abcdefghijk1').score).toBe(3);
    expect(passwordStrength('Abcdefghijk1!').score).toBe(4);
    expect(passwordStrength('Abcdefghijk1!').label).toBe('Fuerte');
  });

  it('vacía no suma nada', () => {
    expect(passwordStrength('').score).toBe(0);
  });
});
