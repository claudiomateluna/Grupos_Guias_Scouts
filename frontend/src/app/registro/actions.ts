'use server';

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function unwrapConfigString(val: unknown): string {
  if (val === null || val === undefined) return '';
  let str = typeof val === 'string' ? val.trim() : String(val).trim();
  while (str.length >= 2 && str.startsWith('"') && str.endsWith('"')) {
    try {
      const parsed = JSON.parse(str);
      if (typeof parsed === 'string') {
        str = parsed.trim();
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return str;
}

export interface ValidarClaveResult {
  valid: boolean;
  error?: string;
}

/**
 * Valida dinámicamente la clave de registro del grupo:
 * 1. Contra configuracion_sitio (categoria: 'seguridad', clave: 'clave_registro') configurada durante el setup.
 * 2. Fallback a variable de entorno NEXT_PUBLIC_REGISTRATION_KEY o '2005'.
 */
export async function validarClaveRegistroAction(
  claveIngresada: string
): Promise<ValidarClaveResult> {
  try {
    const cleanClave = (claveIngresada || '').trim();
    if (!cleanClave) {
      return { valid: false, error: 'La clave de autorización es requerida.' };
    }

    const supabase = getAdminClient();

    // 1. Consultar la clave guardada en configuracion_sitio durante el setup
    const { data: configEntry } = await supabase
      .from('configuracion_sitio')
      .select('valor')
      .eq('categoria', 'seguridad')
      .eq('clave', 'clave_registro')
      .maybeSingle();

    const storedClave = unwrapConfigString(configEntry?.valor);
    if (storedClave) {
      if (cleanClave === storedClave) {
        return { valid: true };
      }
      return { valid: false, error: 'Clave incorrecta. Consulta con los dirigentes de tu grupo.' };
    }

    // 2. Fallback a variable de entorno o clave por defecto '2005'
    const fallbackEnv = (process.env.NEXT_PUBLIC_REGISTRATION_KEY || '2005').trim();
    if (cleanClave === fallbackEnv) {
      return { valid: true };
    }

    return { valid: false, error: 'Clave incorrecta. Consulta con los dirigentes de tu grupo.' };
  } catch (err) {
    console.error('Error al validar clave de registro en grupo:', err);
    return { valid: false, error: 'Error interno al validar la clave.' };
  }
}
