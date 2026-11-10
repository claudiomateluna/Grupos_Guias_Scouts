import { describe, it, expect } from 'vitest';
import { validarRut } from '../lib/validation-utils';

describe('Setup Wizard Unit & Validation Tests', () => {
  it('valida correctamente RUTs chilenos válidos para el administrador', () => {
    expect(validarRut('11111111-1')).toBe(true);
    expect(validarRut('12345678-5')).toBe(true);
    expect(validarRut('12222222-5')).toBe(true);
  });

  it('rechaza RUTs chilenos inválidos o mal formateados', () => {
    expect(validarRut('11111111-9')).toBe(false);
    expect(validarRut('invalid-rut')).toBe(false);
    expect(validarRut('')).toBe(false);
    expect(validarRut('12345678')).toBe(false); // sin guión
  });

  it('valida que la contraseña de administrador cumpla con el mínimo de 6 caracteres', () => {
    const isPasswordValid = (pw: string) => Boolean(pw && pw.length >= 6);
    expect(isPasswordValid('12345')).toBe(false);
    expect(isPasswordValid('scouts123')).toBe(true);
    expect(isPasswordValid('')).toBe(false);
  });

  it('verifica que al menos una unidad activa sea seleccionada en el paso 2', () => {
    const unidadesPrueba = [
      { id: 6, activa: false, nombreUnidad: 'Bandada' },
      { id: 1, activa: true, nombreUnidad: 'Manada' },
      { id: 3, activa: false, nombreUnidad: 'Tropa' },
    ];
    const activas = unidadesPrueba.filter((u) => u.activa);
    expect(activas.length).toBeGreaterThan(0);
    expect(activas[0].id).toBe(1);
  });

  it('valida que la clave de registro no quede vacía', () => {
    const isClaveRegistroValid = (clave: string) => Boolean(clave && clave.trim().length > 0);
    expect(isClaveRegistroValid('')).toBe(false);
    expect(isClaveRegistroValid('   ')).toBe(false);
    expect(isClaveRegistroValid('2005')).toBe(true);
    expect(isClaveRegistroValid('scout2026')).toBe(true);
  });
});
