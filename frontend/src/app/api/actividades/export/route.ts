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
        como_se_cumple,
        objetivo:progresion_objetivos (
          id,
          texto_infantil,
          texto_terminal,
          rango_edad,
          area:progresion_areas (nombre),
          unidad:unidades (nombre, colores)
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

  // Mapeo de objetivos educativos (combinando relación SQL y metadata JSONB de resguardo)
  const metaObjs: any[] = Array.isArray(meta.objetivos_educativos) ? meta.objetivos_educativos : [];
  const objetivosEducativos = (art.articulo_objetivos_educativos || []).map((ao: any) => {
    const obj = ao.objetivo;
    const metaMatch = metaObjs.find(
      (m: any) =>
        m.id === obj?.id ||
        m.codigo === obj?.id ||
        m.texto === obj?.texto_infantil ||
        m.texto_infantil === obj?.texto_infantil
    );
    return {
      codigo: obj?.id || metaMatch?.id || metaMatch?.codigo,
      texto: obj?.texto_infantil || obj?.texto_terminal || metaMatch?.texto || metaMatch?.texto_infantil || '',
      texto_infantil: obj?.texto_infantil || metaMatch?.texto_infantil || metaMatch?.texto || '',
      texto_terminal: obj?.texto_terminal || metaMatch?.texto_terminal || '',
      unidad: obj?.unidad?.nombre || (typeof metaMatch?.unidad === 'object' ? metaMatch?.unidad?.nombre : metaMatch?.unidad) || '',
      area: obj?.area?.nombre || (typeof metaMatch?.area === 'object' ? metaMatch?.area?.nombre : metaMatch?.area) || '',
      rango_edad: obj?.rango_edad || metaMatch?.rango_edad || '',
      color: obj?.unidad?.colores?.primario || metaMatch?.color || '',
      como_se_cumple: ao.como_se_cumple || metaMatch?.como_se_cumple || '',
    };
  });

  const finalObjetivosEd = objetivosEducativos.length > 0 ? objetivosEducativos : metaObjs.map((m: any) => ({
    codigo: m.id || m.codigo,
    texto: m.texto || m.texto_infantil || m.texto_terminal || '',
    texto_infantil: m.texto_infantil || m.texto || '',
    texto_terminal: m.texto_terminal || '',
    unidad: typeof m.unidad === 'object' ? m.unidad?.nombre : (m.unidad || ''),
    area: typeof m.area === 'object' ? m.area?.nombre : (m.area || ''),
    rango_edad: m.rango_edad || '',
    color: typeof m.unidad === 'object' ? m.unidad?.colores?.primario : (m.color || ''),
    como_se_cumple: m.como_se_cumple || '',
  }));

  const packageData: ScoutActivityPackage = {
    schema_version: '1.0',
    exportado_desde: {
      nombre_grupo: process.env.NEXT_PUBLIC_SITE_NAME || 'Comunidad Guías y Scouts',
      url_sitio: process.env.NEXT_PUBLIC_SITE_URL || 'https://nuamana.cl',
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
        objetivos_generales: Array.isArray(meta.objetivos_generales || meta.objetivos)
          ? (meta.objetivos_generales || meta.objetivos).join(', ')
          : (typeof (meta.objetivos_generales || meta.objetivos) === 'string' && ((meta.objetivos_generales || meta.objetivos).includes('\n') || (meta.objetivos_generales || meta.objetivos).includes(';'))
              ? (meta.objetivos_generales || meta.objetivos).split(/[\n;]+/).map((s: string) => s.trim()).filter(Boolean).join(', ')
              : (meta.objetivos_generales || meta.objetivos || '')),
        variaciones: meta.variaciones || '',
        recomendaciones: meta.recomendaciones || '',
        justificacion_areas: meta.justificacion_areas || '',
        objetivos_educativos: finalObjetivosEd,
        descargas: Array.isArray(meta.descargas) ? meta.descargas : [],
        origen_atribucion: {
          autor_nombre: 'Comunidad Guías y Scouts',
          grupo_origen: process.env.NEXT_PUBLIC_SITE_NAME || 'Comunidad Guías y Scouts',
          url_original: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://nuamana.cl'}/blog/${art.slug}`,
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
