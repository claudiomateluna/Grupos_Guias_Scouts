import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { ScoutActivityPackage } from '@/types/interoperabilidad';

export const dynamic = 'force-dynamic';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug');
  const id = searchParams.get('id');

  if (!slug && !id) {
    return NextResponse.json(
      { error: 'Debe proporcionar slug o id de la actividad' },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  let query = supabase
    .from('articulos')
    .select(`
      id,
      titulo,
      slug,
      extracto,
      contenido,
      imagen_destacada,
      etiquetas,
      metadata,
      created_at,
      articulo_categorias (
        categorias (
          id,
          nombre,
          slug
        )
      ),
      articulo_objetivos_educativos (
        objetivo:progresion_objetivos (
          id,
          texto_infantil,
          texto_terminal,
          rango_edad,
          area:progresion_areas (nombre),
          unidad:unidades (nombre)
        )
      )
    `);

  if (slug) {
    query = query.eq('slug', slug);
  } else if (id) {
    query = query.eq('id', id);
  }

  const { data: art, error } = await query.maybeSingle();

  if (error || !art) {
    return NextResponse.json(
      { error: 'Actividad no encontrada' },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const linkedCats = (art.articulo_categorias || [])
    .map((ac: any) => ac.categorias?.slug)
    .filter(Boolean) as string[];

  const meta = (art.metadata || {}) as Record<string, any>;

  const objetivosEducativos = (art.articulo_objetivos_educativos || []).map((ao: any) => {
    const obj = ao.objetivo;
    return {
      codigo: obj?.id,
      texto: obj?.texto_infantil || obj?.texto_terminal || '',
      unidad: obj?.unidad?.nombre || '',
      area: obj?.area?.nombre || '',
      rango_edad: obj?.rango_edad || '',
      como_se_cumple: ao.como_se_cumple || '',
    };
  });

  const packageData: ScoutActivityPackage = {
    schema_version: '1.0',
    exportado_desde: {
      nombre_grupo: process.env.NEXT_PUBLIC_SITE_NAME || 'Grupo Guías y Scouts',
      url_sitio: process.env.NEXT_PUBLIC_SITE_URL || '',
      fecha_exportacion: new Date().toISOString(),
    },
    actividad: {
      titulo: art.titulo,
      slug: art.slug,
      extracto: art.extracto || '',
      contenido_html: art.contenido || '',
      imagen_destacada: art.imagen_destacada || '',
      etiquetas: art.etiquetas || [],
      categorias_slugs: linkedCats,
      metadata: {
        unidades: Array.isArray(meta.unidades) ? meta.unidades : [],
        areas_desarrollo: Array.isArray(meta.areas_desarrollo)
          ? meta.areas_desarrollo
          : (Array.isArray(meta.areas) ? meta.areas : []),
        duracion: meta.duracion || '',
        cantidad: meta.cantidad || '',
        lugares: Array.isArray(meta.lugares) ? meta.lugares : (meta.lugar ? [meta.lugar] : []),
        materiales: Array.isArray(meta.materiales) ? meta.materiales.join(', ') : (meta.materiales || ''),
        objetivos_generales: Array.isArray(meta.objetivos) ? meta.objetivos.join('\n') : (meta.objetivos || ''),
        variaciones: meta.variaciones || '',
        recomendaciones: meta.recomendaciones || '',
        justificacion_areas: meta.justificacion_areas || '',
        objetivos_educativos: objetivosEducativos.length > 0 ? objetivosEducativos : (meta.objetivos_educativos || []),
        descargas: Array.isArray(meta.descargas) ? meta.descargas : [],
        origen_atribucion: {
          autor_nombre: 'Comunidad Guías y Scouts',
          grupo_origen: process.env.NEXT_PUBLIC_SITE_NAME || 'Grupo Guías y Scouts',
          url_original: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/blog/${art.slug}`,
        },
      },
    },
  };

  return NextResponse.json(packageData, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}
