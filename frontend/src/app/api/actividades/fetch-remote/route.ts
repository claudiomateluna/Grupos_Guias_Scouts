import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { ScoutActivityPackage } from '@/types/interoperabilidad';

export const dynamic = 'force-dynamic';

function buildPackageFromArt(art: any, originUrl: string): ScoutActivityPackage {
  const linkedCats = (art.articulo_categorias || [])
    .map((ac: any) => ac.categorias?.slug)
    .filter(Boolean) as string[];

  const meta = (art.metadata || {}) as Record<string, any>;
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

  return {
    schema_version: '1.0',
    exportado_desde: {
      nombre_grupo: process.env.NEXT_PUBLIC_SITE_NAME || 'Distrito Guías y Scouts',
      url_sitio: originUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://nuamana.cl',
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
          grupo_origen: process.env.NEXT_PUBLIC_SITE_NAME || 'Distrito Guías y Scouts',
          url_original: `${originUrl}/blog/${art.slug}`,
        },
      },
    },
  };
}

function extractPackageFromHtml(html: string, originalUrl: string, slug: string): ScoutActivityPackage | null {
  let titulo = '';
  let extracto = '';
  let imagen = '';
  let contenido = '';
  const categorias: string[] = [];

  // 1. Parse JSON-LD
  const jsonLdRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = jsonLdRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed['@graph'])
        ? parsed['@graph']
        : [parsed];

      for (const item of items) {
        const itemType = item['@type'];
        const isArticle =
          itemType === 'Article' ||
          (Array.isArray(itemType) && itemType.includes('Article')) ||
          !!item.headline;

        if (isArticle) {
          if (!titulo) titulo = item.headline || item.name || '';
          if (!extracto) extracto = item.description || '';
          if (!imagen) {
            const img = item.image;
            if (typeof img === 'object' && img?.url) imagen = img.url;
            else if (typeof img === 'string') imagen = img;
          }
          if (!contenido && item.articleBody) {
            const paragraphs = item.articleBody
              .split(/\n\s*\n|\n/)
              .map((p: string) => p.trim())
              .filter(Boolean);
            contenido = paragraphs.map((p: string) => `<p>${p}</p>`).join('');
          }
          if (item.articleSection) {
            const sec = String(item.articleSection).toLowerCase().trim();
            const secSlug = sec.replace(/\s+/g, '-');
            if (secSlug && !categorias.includes(secSlug)) categorias.push(secSlug);
          }
        } else if (itemType === 'BreadcrumbList') {
          const list = item.itemListElement || [];
          for (const el of list) {
            if (el.item && typeof el.item === 'string') {
              try {
                const u = new URL(el.item);
                const segs = u.pathname.split('/').filter(Boolean);
                for (const seg of segs) {
                  if (seg !== 'blog' && seg !== slug && !categorias.includes(seg)) {
                    categorias.push(seg);
                  }
                }
              } catch {
                // Ignore url parse errors
              }
            }
          }
        }
      }
    } catch {
      // Ignore invalid JSON-LD blocks
    }
  }

  // 2. OpenGraph Fallbacks
  if (!titulo) {
    const m = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i) ||
              html.match(/<meta[^>]*name=["']title["'][^>]*content=["']([^"']*)["']/i) ||
              html.match(/<title[^>]*>([^<]*)<\/title>/i);
    if (m) titulo = m[1].trim();
  }

  if (!extracto) {
    const m = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i) ||
              html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
    if (m) extracto = m[1].trim();
  }

  if (!imagen) {
    const m = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i);
    if (m) imagen = m[1].trim();
  }

  // 3. Fallback de contenido desde el DOM si aún no se tiene
  if (!contenido) {
    const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    if (articleMatch) {
      contenido = articleMatch[1].trim();
    } else if (extracto) {
      contenido = `<p>${extracto}</p>`;
    }
  }

  if (!titulo) {
    return null;
  }

  return {
    schema_version: '1.0',
    exportado_desde: {
      nombre_grupo: 'Web Remota',
      url_sitio: originalUrl,
      fecha_exportacion: new Date().toISOString(),
    },
    actividad: {
      titulo,
      slug: slug || 'actividad-importada',
      extracto,
      contenido_html: contenido,
      imagen_destacada: imagen,
      etiquetas: [],
      categorias_slugs: categorias,
      metadata: {
        unidades: [],
        areas_desarrollo: [],
        duracion: '',
        cantidad: '',
        lugares: [],
        materiales: '',
        objetivos_generales: '',
        variaciones: '',
        recomendaciones: '',
        justificacion_areas: '',
        objetivos_educativos: [],
        descargas: [],
        origen_atribucion: {
          autor_nombre: 'Comunidad Guías y Scouts',
          grupo_origen: 'Importación Externa',
          url_original: originalUrl,
        },
      },
    },
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ error: 'Falta el parámetro url' }, { status: 400 });
  }

  try {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl.trim());
    } catch {
      return NextResponse.json({ error: 'URL inválida' }, { status: 400 });
    }

    let slug = '';
    if (parsedUrl.pathname.includes('/blog/')) {
      const parts = parsedUrl.pathname.split('/').filter(Boolean);
      slug = parts[parts.length - 1] || '';
    }

    // 1. Si tenemos un slug, verificar si existe en la base de datos local
    if (slug) {
      try {
        const { data: localArt } = await supabase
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
          `)
          .eq('slug', slug)
          .maybeSingle();

        if (localArt) {
          const pkg = buildPackageFromArt(localArt, parsedUrl.origin);
          return NextResponse.json(pkg);
        }
      } catch (e) {
        // Fallback silently to remote fetch
      }
    }

    // 2. Si no está en BD local, intentar consultar el endpoint /api/actividades/export del origen
    if (slug) {
      const exportUrl = `${parsedUrl.origin}/api/actividades/export?slug=${encodeURIComponent(slug)}`;
      try {
        const exportRes = await fetch(exportUrl, {
          headers: { Accept: 'application/json' },
          next: { revalidate: 0 },
        });

        const contentType = exportRes.headers.get('content-type') || '';
        if (exportRes.ok && contentType.includes('application/json')) {
          const data = await exportRes.json();
          if (data && data.actividad) {
            return NextResponse.json(data);
          }
        }
      } catch {
        // Fallback to direct fetch
      }
    }

    // 3. Consultar directamente targetUrl (puede ser un JSON directo o una página web HTML)
    const directRes = await fetch(targetUrl.trim(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'application/json,text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      next: { revalidate: 0 },
    });

    if (!directRes.ok) {
      return NextResponse.json(
        { error: `No se pudo obtener la actividad remota (código ${directRes.status})` },
        { status: directRes.status }
      );
    }

    const contentType = directRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const directJson = await directRes.json();
      return NextResponse.json(directJson);
    }

    // Si es HTML, extraer datos mediante JSON-LD / OpenGraph
    const html = await directRes.text();
    const scrapedPkg = extractPackageFromHtml(html, targetUrl.trim(), slug);

    if (scrapedPkg && scrapedPkg.actividad?.titulo) {
      return NextResponse.json(scrapedPkg);
    }

    return NextResponse.json(
      { error: 'No se encontraron datos estructurados de actividad en la URL proporcionada' },
      { status: 422 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error al consultar la URL remota' },
      { status: 500 }
    );
  }
}
