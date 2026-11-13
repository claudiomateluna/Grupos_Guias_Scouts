/**
 * Valida un RUT chileno (con guion y dígito verificador).
 * Soporta guion normal (-) y guion largo (‐).
 * 
 * @param rut string con formato 12345678-9 o 12345678-K
 * @returns boolean indicando si el RUT es válido
 */
export const parseFechaLocal = (fechaStr?: string | null): Date | null => {
  if (!fechaStr) return null;
  const clean = fechaStr.trim();
  if (!clean) return null;
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, year, month, day] = match;
    return new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
  }
  return new Date(clean);
};

/**
 * Normaliza un RUT chileno eliminando puntos, espacios y ceros iniciales en el cuerpo,
 * retornando el formato canónico número-DV (ej: "8504826-0" o "12345678-5").
 */
export const normalizeRut = (rut?: string | null): string => {
  if (!rut) return '';
  const clean = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 2) return clean;
  const dv = clean.slice(-1);
  const num = clean.slice(0, -1).replace(/^0+/, '');
  return `${num}-${dv}`;
};

/**
 * Valida un RUT chileno (con guion y dígito verificador).
 * Soporta puntos opcionales, guion normal (-) y guion largo (‐).
 * 
 * @param rut string con formato 12345678-9, 12.345.678-9 o 12345678-K
 * @returns boolean indicando si el RUT es válido
 */
export const validarRut = (rut: string): boolean => {
  if (!rut) return false;
  const clean = rut.trim().replace(/\./g, '');
  // Acepta números seguidos de guion y dígito verificador (número o k/K)
  if (!/^[0-9]+[-|‐]{1}[0-9kK]{1}$/.test(clean)) return false;
  const [numero, dv] = clean.split(/[-|‐]/);
  if (!numero || !dv) return false;

  let sum = 0;
  let mul = 2;
  for (let i = numero.length - 1; i >= 0; i--) {
    sum += parseInt(numero[i], 10) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const res = 11 - (sum % 11);
  const expectedDv = res === 11 ? '0' : res === 10 ? 'k' : res.toString();
  return expectedDv === dv.toLowerCase();
};
