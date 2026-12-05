'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidateTag, revalidatePath } from 'next/cache';
import { validarRut, normalizeRut, validarEmail, validarTelefonoChileno } from '@/lib/validation-utils';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export interface FirstRunStatus {
  isFirstRun: boolean;
  adminCount: number;
}

export interface SetupUnitInput {
  id: number;
  activa: boolean;
  nombreUnidad: string;
}

export interface SetupFormData {
  // 1. Identidad
  nombreGrupo: string;
  nombreCorto: string;
  pretitulo: string;
  slogan: string;
  mision: string;
  lema?: string;
  zona: string;
  distrito: string;
  comuna: string;

  // 2. Unidades
  unidades: SetupUnitInput[];

  // 3. Administrador
  adminNombres: string;
  adminApellidos: string;
  adminRut: string;
  adminEmail: string;
  adminPassword: string;
  adminTelefono: string;
  adminReligion: string;
  adminSexo: string;
  adminFechaNacimiento: string;

  // 4. Seguridad
  claveRegistro: string;
}

/**
 * Consulta si el sistema se encuentra en estado de Primer Uso (0 administradores).
 */
export async function checkIsFirstRun(): Promise<FirstRunStatus> {
  try {
    const supabase = getAdminClient();
    const { count, error } = await supabase
      .from('perfiles')
      .select('*', { count: 'exact', head: true })
      .eq('rol_id', 1);

    if (error) {
      console.error('Error al verificar estado de primer uso:', error);
      return { isFirstRun: false, adminCount: 1 };
    }

    const adminCount = count || 0;
    return {
      isFirstRun: adminCount === 0,
      adminCount,
    };
  } catch (err) {
    console.error('Excepción al consultar primer uso:', err);
    return { isFirstRun: false, adminCount: 1 };
  }
}

/**
 * Procesa y finaliza el Asistente de Configuración Inicial (First-Run Wizard).
 * Solo se ejecuta si NO existe ningún administrador registrado.
 */
export async function completeSetupAction(data: SetupFormData): Promise<{
  success: boolean;
  error?: string;
  authRut?: string;
}> {
  try {
    // 1. Verificación de seguridad: Impedir ejecución si ya existe un administrador
    const { isFirstRun } = await checkIsFirstRun();
    if (!isFirstRun) {
      return {
        success: false,
        error: 'El sistema ya fue configurado previamente. El asistente inicial está deshabilitado por seguridad.',
      };
    }

    // 2. Validaciones básicas de integridad
    if (!data.nombreGrupo || !data.nombreCorto) {
      return { success: false, error: 'El nombre del grupo es obligatorio.' };
    }
    if (!data.adminRut || !validarRut(data.adminRut)) {
      return { success: false, error: 'El R.U.T. del administrador no es válido.' };
    }
    if (!data.adminEmail || !validarEmail(data.adminEmail)) {
      return { success: false, error: 'El correo electrónico del administrador no tiene un formato válido.' };
    }
    if (data.adminTelefono && !validarTelefonoChileno(data.adminTelefono)) {
      return { success: false, error: 'El teléfono de contacto debe tener 9 dígitos (+56 9 XXXX XXXX).' };
    }
    if (!data.adminPassword || data.adminPassword.length < 6) {
      return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    const supabase = getAdminClient();
    const cleanRut = normalizeRut(data.adminRut) || data.adminRut.trim().toUpperCase().replace(/\./g, '');

    // 3. Crear usuario en auth.users
    const siteDomain = process.env.NEXT_PUBLIC_SITE_DOMAIN || 'migrupoguiascout.cl';
    const authInternalEmail = `${cleanRut}@${siteDomain}`;
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: authInternalEmail,
      password: data.adminPassword,
      email_confirm: true,
      user_metadata: {
        nombres: data.adminNombres.trim(),
        apellidos: data.adminApellidos.trim(),
        real_email: data.adminEmail.trim().toLowerCase(),
      },
    });

    if (authError || !authData.user) {
      console.error('Error al crear usuario auth en setup:', authError);
      return {
        success: false,
        error: authError?.message || 'No se pudo crear la cuenta de usuario del administrador.',
      };
    }

    const userId = authData.user.id;

    // 4. Crear perfil en public.perfiles con rol_id = 1 (Admin) y estado 'aprobado'
    const { error: perfilError } = await supabase.from('perfiles').upsert({
      id: userId,
      nombres: data.adminNombres.trim(),
      apellidos: data.adminApellidos.trim(),
      rut: cleanRut,
      email: data.adminEmail.trim().toLowerCase(),
      telefono: data.adminTelefono?.trim() || '+56900000000',
      religion: data.adminReligion || 'Laica / No profesa',
      sexo: data.adminSexo || 'No especifica',
      fecha_nacimiento: data.adminFechaNacimiento || '1990-01-01',
      direccion: 'Local del Grupo',
      comuna: data.comuna || data.distrito || 'Santiago',
      rol_id: 1, // Administrador Maestro
      estado: 'aprobado',
    });

    if (perfilError) {
      console.error('Error al guardar perfil admin en setup:', perfilError);
      return {
        success: false,
        error: `Error al crear perfil de administrador: ${perfilError.message}`,
      };
    }

    // 5. Guardar configuración institucional en public.configuracion_sitio
    const sloganVal = (data.slogan || data.lema || 'Siempre Guia - Siempre Scout').trim();
    const misionVal = (data.mision || 'Nuestra misión es contribuir a la educación de jóvenes para que participen en la construcción de un mundo mejor.').trim();

    const brandingEntries = [
      { categoria: 'branding', clave: 'nombre_grupo', valor: data.nombreGrupo.trim(), descripcion: 'Nombre oficial del Grupo Scout' },
      { categoria: 'branding', clave: 'nombre_corto', valor: data.nombreCorto.trim(), descripcion: 'Nombre corto para encabezados' },
      { categoria: 'branding', clave: 'copyright', valor: data.nombreGrupo.trim(), descripcion: 'Nombre de la entidad para copyright' },
      { categoria: 'branding', clave: 'pretitulo', valor: (data.pretitulo || 'Guías y Scouts').trim(), descripcion: 'Texto pre-título' },
      { categoria: 'branding', clave: 'slogan', valor: sloganVal, descripcion: 'Slogan del encabezado' },
      { categoria: 'branding', clave: 'mision', valor: misionVal, descripcion: 'Misión del Grupo' },
      { categoria: 'branding', clave: 'lema', valor: sloganVal, descripcion: 'Lema del Grupo' },
      { categoria: 'branding', clave: 'zona', valor: (data.zona || 'Zona').trim(), descripcion: 'Zona scout oficial' },
      { categoria: 'branding', clave: 'distrito', valor: (data.distrito || 'Distrito').trim(), descripcion: 'Distrito scout oficial' },
      ...(data.comuna?.trim()
        ? [{ categoria: 'contact', clave: 'ciudad', valor: data.comuna.trim(), descripcion: 'Comuna / Ciudad del Grupo' }]
        : []),
      { categoria: 'seguridad', clave: 'clave_registro', valor: (data.claveRegistro || '2005').trim(), descripcion: 'Clave de registro de miembros' },
      { categoria: 'seo', clave: 'title', valor: `${data.nombreGrupo.trim()} - ${sloganVal}`, descripcion: 'Título SEO del sitio' },
      { categoria: 'seo', clave: 'description', valor: `Portal oficial del ${data.nombreGrupo.trim()}. ${misionVal}`, descripcion: 'Descripción SEO' },
    ];

    for (const entry of brandingEntries) {
      await supabase.from('configuracion_sitio').upsert(
        {
          categoria: entry.categoria,
          clave: entry.clave,
          valor: JSON.stringify(entry.valor),
          descripcion: entry.descripcion,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'categoria,clave' }
      );
    }

    // 6. Actualizar estado activo y nombres propios de las unidades
    if (data.unidades && data.unidades.length > 0) {
      for (const u of data.unidades) {
        const updatePayload: { activa: boolean; nombre_unidad?: string } = {
          activa: u.activa,
        };
        if (u.nombreUnidad?.trim()) {
          updatePayload.nombre_unidad = u.nombreUnidad.trim();
        }
        await supabase
          .from('unidades')
          .update(updatePayload)
          .eq('id', u.id);
      }
    }

    // 7. Revalidar etiquetas de caché de Next.js
    try {
      revalidateTag('site-config', { expire: 60 });
      revalidatePath('/', 'layout');
      revalidatePath('/panel', 'layout');
    } catch {
      // Ignorar en entornos de testing donde revalidateTag no tiene contexto de request
    }

    return {
      success: true,
      authRut: cleanRut,
    };
  } catch (err: unknown) {
    console.error('Excepción general en completeSetupAction:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Error inesperado al completar la configuración.',
    };
  }
}
