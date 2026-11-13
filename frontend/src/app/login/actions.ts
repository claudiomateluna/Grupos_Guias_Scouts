'use server';

import { createClient } from '@supabase/supabase-js';
import { normalizeRut } from '@/lib/validation-utils';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54421';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Resuelve el email exacto registrado en Supabase Auth a partir de un R.U.T. o correo,
 * consultando la tabla de perfiles y obteniendo el usuario de autenticación real.
 */
export async function resolveAuthEmailAction(identifier: string): Promise<{
  success: boolean;
  email?: string;
  candidateEmails?: string[];
  error?: string;
}> {
  try {
    const trimmed = identifier?.trim() || '';
    if (!trimmed) {
      return { success: false, error: 'Identificador vacío' };
    }

    if (trimmed.includes('@')) {
      return { success: true, email: trimmed.toLowerCase() };
    }

    const clean = trimmed.replace(/[^0-9kK]/g, '').toUpperCase();
    if (clean.length < 2) {
      return { success: false, error: 'RUT demasiado corto' };
    }

    const dv = clean.slice(-1);
    const num = clean.slice(0, -1).replace(/^0+/, '');
    const canonical = `${num}-${dv}`;
    const padded = `0${num}-${dv}`;
    const rawWithHyphen = clean.slice(0, -1) + '-' + dv;

    const supabase = getAdminClient();

    const { data: perfil } = await supabase
      .from('perfiles')
      .select('id, rut')
      .or(`rut.eq.${canonical},rut.eq.${padded},rut.eq.${rawWithHyphen}`)
      .limit(1)
      .maybeSingle();

    if (perfil) {
      const { data: authUser } = await supabase.auth.admin.getUserById(perfil.id);
      if (authUser?.user?.email) {
        return { success: true, email: authUser.user.email };
      }
    }

    const domainList: string[] = [
      process.env.NEXT_PUBLIC_AUTH_DOMAIN,
      process.env.NEXT_PUBLIC_SITE_DOMAIN,
      'migrupoguiascout.cl',
      'nuamana.cl',
      'gruposcout.internal',
    ].filter((d): d is string => Boolean(d) && !d?.includes(':'));

    const candidateEmails: string[] = [];
    const rutVariants = Array.from(new Set([canonical.toLowerCase(), padded.toLowerCase(), rawWithHyphen.toLowerCase()]));

    for (const d of Array.from(new Set(domainList))) {
      for (const r of rutVariants) {
        candidateEmails.push(`${r}@${d}`);
      }
    }

    return {
      success: true,
      email: candidateEmails[0],
      candidateEmails,
    };
  } catch (err) {
    console.error('Error al resolver email de autenticación por RUT:', err);
    return { success: false, error: 'Error interno al resolver credenciales' };
  }
}
