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

/**
 * Valida formato estándar de correo electrónico.
 */
export const validarEmail = (email?: string | null): boolean => {
  if (!email) return false;
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return regex.test(email.trim());
};

/**
 * Aplica máscara de teléfono chileno (+56 9 XXXX XXXX).
 */
export const aplicarMascaraTelefono = (valor: string): string => {
  let digits = valor.replace(/\D/g, '');
  if (digits.startsWith('56')) {
    digits = digits.slice(2);
  }
  if (!digits.startsWith('9') && digits.length > 0) {
    digits = '9' + digits;
  }
  digits = digits.slice(0, 9);

  let formatted = '+56';
  if (digits.length > 0) {
    formatted += ' ' + digits.substring(0, 1);
  }
  if (digits.length > 1) {
    formatted += ' ' + digits.substring(1, 5);
  }
  if (digits.length > 5) {
    formatted += ' ' + digits.substring(5, 9);
  }
  return formatted;
};

/**
 * Valida teléfono celular chileno de 9 dígitos (+56 9 XXXX XXXX).
 */
export const validarTelefonoChileno = (telefono?: string | null): boolean => {
  if (!telefono) return false;
  let digits = telefono.replace(/\D/g, '');
  if (digits.startsWith('56')) {
    digits = digits.slice(2);
  }
  return digits.length === 9 && digits.startsWith('9');
};
