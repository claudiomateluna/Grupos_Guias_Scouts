'use server';

/**
 * Server Action: Save Site Config
 * Validates input with Zod schema, verifies admin role via passed token,
 * upserts into configuracion_sitio, and revalidates the site-config cache.
 */

import { revalidateTag, revalidatePath } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import type { SchemaId } from '@/lib/admin-zones';
import { schemaResolver } from '@/lib/site-config.validation';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getSupabaseAnon(accessToken?: string) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    },
  });
}

function getSupabaseAdmin() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
}

export interface SaveSiteConfigResult {
  success: boolean;
  errors?: string[];
}

/**
 * Verifies the current user is an admin (rol_id = 1) using the passed access token.
 */
async function verifyAdmin(accessToken: string): Promise<{ userId: string } | null> {
  const supabase = getSupabaseAnon(accessToken);

  const { data: { user } } = await supabase.auth.getUser(accessToken);
  if (!user) return null;

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol_id')
    .eq('id', user.id)
    .single();

  if (!perfil || perfil.rol_id !== 1) return null;

  return { userId: user.id };
}

/**
 * Saves site configuration for a schema id (a plain category or a per-card
 * partial subset). Resolves the category + Zod schema via schemaResolver and
 * upserts ONLY the submitted keys into configuracion_sitio.
 * @param schemaId - Schema id to save; plain category ids keep the full-category
 *   behavior, the 4 partial ids validate only the submitted keys of their card.
 * @param accessToken - The user's Supabase access token (passed from client)
 */
export async function saveSiteConfig(
  schemaId: SchemaId,
  data: Record<string, unknown>,
  accessToken: string,
  grupoId?: string | null
): Promise<SaveSiteConfigResult> {
  // 1. Verify admin role server-side using the passed token
  const admin = await verifyAdmin(accessToken);
  if (!admin) {
    return { success: false, errors: ['No autorizado: solo administradores pueden cambiar la configuración'] };
  }

  const supabase = getSupabaseAdmin();
  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol_id, grupo_id')
    .eq('id', admin.userId)
    .single();

  // If the user belongs to a specific group, enforce saving ONLY to their group
  const targetGrupoId = perfil?.grupo_id ? perfil.grupo_id : grupoId;

  // 2. Resolve the schema + category for this schema id
  const resolved = schemaResolver[schemaId];
  if (!resolved) {
    return { success: false, errors: ['Categoría inválida'] };
  }
  const { category, schema } = resolved;

  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.issues.map((e: { message: string }) => e.message);
    return { success: false, errors };
  }
  const validatedData = result.data as Record<string, unknown>;

  // A) SCOPED TO A GRUPO: Update public.grupos
  if (targetGrupoId) {
    const { data: grupo, error: gErr } = await supabase
      .from('grupos')
      .select('*')
      .eq('id', targetGrupoId)
      .single();

    if (gErr || !grupo) {
      return { success: false, errors: ['Grupo no encontrado'] };
    }

    const currentConfig = (grupo.configuracion || {}) as Record<string, any>;
    const currentCategoryConfig = (currentConfig[category] || {}) as Record<string, any>;
    const updatedCategoryConfig = { ...currentCategoryConfig, ...validatedData };
    const updatedConfig = { ...currentConfig, [category]: updatedCategoryConfig };

    const updates: Record<string, any> = {
      configuracion: updatedConfig,
    };

    if (category === 'branding') {
      if (typeof validatedData.nombre_grupo === 'string' && validatedData.nombre_grupo.trim()) {
        updates.nombre = validatedData.nombre_grupo.trim();
      }
      if (typeof validatedData.nombre_corto === 'string' && validatedData.nombre_corto.trim()) {
        updatedConfig.nombre_corto = validatedData.nombre_corto.trim();
      }
      if (typeof validatedData.slogan === 'string') {
        updatedConfig.slogan = validatedData.slogan.trim();
      }
      if (typeof validatedData.zona === 'string' && validatedData.zona.trim()) {
        updatedConfig.zona = validatedData.zona.trim();
        updatedCategoryConfig.zona = validatedData.zona.trim();
      }
      if (typeof validatedData.distrito === 'string' && validatedData.distrito.trim()) {
        updatedConfig.distrito = validatedData.distrito.trim();
        updatedCategoryConfig.distrito = validatedData.distrito.trim();
      }
      if (typeof validatedData.nombre_pj === 'string') {
        updatedConfig.nombre_pj = validatedData.nombre_pj.trim();
        updatedCategoryConfig.nombre_pj = validatedData.nombre_pj.trim();
      }
      if (typeof validatedData.rut_pj === 'string') {
        updatedConfig.rut_pj = validatedData.rut_pj.trim();
        updatedCategoryConfig.rut_pj = validatedData.rut_pj.trim();
      }
    }
    if (category === 'contact') {
      if (typeof validatedData.direccion === 'string') {
        updates.direccion_local = validatedData.direccion.trim();
      }
      if (typeof validatedData.horarios === 'string') {
        updates.horarios_funcionamiento = validatedData.horarios.trim();
      }
    }

    const { error: updateErr } = await supabase
      .from('grupos')
      .update(updates)
      .eq('id', targetGrupoId);

    if (updateErr) {
      return { success: false, errors: [`Error al actualizar grupo: ${updateErr.message}`] };
    }

    revalidateTag('site-config', { expire: 60 });
    revalidatePath('/', 'layout');
    return { success: true };
  }

  // B) SCOPED TO DISTRITO: Upsert each submitted key into configuracion_sitio
  const errors: string[] = [];

  for (const [clave, valor] of Object.entries(validatedData)) {
    const { error } = await supabase
      .from('configuracion_sitio')
      .upsert(
        {
          categoria: category,
          clave,
          valor: JSON.parse(JSON.stringify(valor)),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'categoria,clave' }
      );

    if (error) {
      console.error(`[save-site-config] Error upserting ${category}.${clave}:`, error.message);
      errors.push(`Error al guardar ${clave}: ${error.message}`);
    }
  }

  // Sincronizar datos distritales en public.distritos
  if (category === 'branding') {
    const distUpdates: Record<string, any> = {};
    if (typeof validatedData.nombre_grupo === 'string' && validatedData.nombre_grupo.trim()) {
      distUpdates.nombre = validatedData.nombre_grupo.trim();
    }
    if (typeof validatedData.slogan === 'string' && validatedData.slogan.trim()) {
      distUpdates.lema = validatedData.slogan.trim();
    }
    if (Object.keys(distUpdates).length > 0) {
      await supabase.from('distritos').update(distUpdates).neq('id', '00000000-0000-0000-0000-000000000000');
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  // 4. Revalidate the site-config cache so all pages see the new values.
  revalidateTag('site-config', { expire: 60 });
  revalidatePath('/', 'layout');

  return { success: true };
}
