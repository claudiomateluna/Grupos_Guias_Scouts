import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { ScoutActivityPackage } from '@/types/interoperabilidad';

export const dynamic = 'force-dynamic';

const PARTICIPANTES_OPTIONS = [
  'individual', '02 participantes', '04 participantes', '06 participantes', '08 participantes', 
  '10 participantes', '12 participantes', '16 participantes', '24 participantes', '32 participantes'
];

function normalizeCantidad(val: any): string {
  if (!val) return '';
  const s = String(val).trim();
  const direct = PARTICIPANTES_OPTIONS.find((p) => p.toLowerCase() === s.toLowerCase());
  if (direct) return direct;
  const digits = s.replace(/\D/g, '');
  if (digits) {
    const n = parseInt(digits, 10);
    if (n === 1) return 'individual';
    const padded = `${n < 10 ? '0' + n : n} participantes`;
    const found = PARTICIPANTES_OPTIONS.find((p) => p === padded);
    if (found) return found;
    return `${n} participantes`;
  }
  return s;
}

function formatTextToSemanticHtml(raw: string): string {
  if (!raw) return '';
  if (/<(p|div|ul|ol|table|h1|h2|h3|h4)[\s>]/i.test(raw)) {
    return raw;
  }

  if (raw.includes('•')) {
    const parts = raw.split('•').map((p) => p.trim()).filter(Boolean);
    const htmlBlocks: string[] = [];

    parts.forEach((part, index) => {
      let formatted = part;
      const colonIdx = formatted.indexOf(':');
      if (colonIdx > 0 && colonIdx < 50) {
        const label = formatted.slice(0, colonIdx + 1);
        const rest = formatted.slice(colonIdx + 1).trim();
        formatted = `<strong>${label}</strong> ${rest}`;
      }

      if (index === 0 && !raw.trim().startsWith('•')) {
        htmlBlocks.push(`<p>${formatted}</p>`);
      } else {
        htmlBlocks.push(`<p><br>• ${formatted}</p>`);
      }
    });

    return `<div>${htmlBlocks.join('')}</div>`;
  }

  const paras = raw.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paras.length > 1) {
    const blocks = paras.map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`);
    return `<div>${blocks.join('')}</div>`;
  }

  return `<p>${raw}</p>`;
}

function parseIsoDuration(dur: string): string {
  if (!dur || !dur.startsWith('PT')) return dur || '';
  const m = dur.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return dur;
  const hours = parseInt(m[1] || '0', 10);
  const minutes = parseInt(m[2] || '0', 10);
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}min`;
  if (hours > 0) return `${hours} hora${hours > 1 ? 's' : ''}`;
  if (minutes > 0) return `${minutes} minutos`;
  return dur;
}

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
        cantidad: normalizeCantidad(meta.cantidad || meta.participantes || ''),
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

async function extractPackageFromHtml(html: string, originalUrl: string, slug: string): Promise<ScoutActivityPackage | null> {
  let titulo = '';
  let extracto = '';
  let imagen = '';
  let contenido = '';
  const etiquetas: string[] = [];
  const categorias: string[] = [];
  const unidades: string[] = [];
  const areas: string[] = [];
  const lugares: string[] = [];
  let duracion = '';
  let cantidad = '';
  let materiales = '';
  let objetivos_generales = '';
  let variaciones = '';
  let recomendaciones = '';
  const objetivos_educativos: Array<{
    codigo?: string;
    texto: string;
    texto_infantil: string;
    texto_terminal: string;
    como_se_cumple?: string;
    unidad: string;
    area: string;
    rango_edad?: string;
    color?: string;
  }> = [];
  let autor_nombre = 'Comunidad Guías y Scouts';
  let grupo_origen = 'Web Remota';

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
            contenido = formatTextToSemanticHtml(String(item.articleBody));
          }

          if (item.author) {
            if (typeof item.author === 'object' && item.author.name) autor_nombre = item.author.name;
            else if (typeof item.author === 'string') autor_nombre = item.author;
          }
          if (item.publisher) {
            if (typeof item.publisher === 'object' && item.publisher.name) grupo_origen = item.publisher.name;
            else if (typeof item.publisher === 'string') grupo_origen = item.publisher;
          }

          // Keywords / Etiquetas
          if (item.keywords) {
            if (typeof item.keywords === 'string') {
              item.keywords.split(',').forEach((k: string) => {
                const clean = k.trim();
                if (clean && !etiquetas.includes(clean)) etiquetas.push(clean);
              });
            } else if (Array.isArray(item.keywords)) {
              item.keywords.forEach((k: any) => {
                const clean = String(k).trim();
                if (clean && !etiquetas.includes(clean)) etiquetas.push(clean);
              });
            }
          }

          // Unidades (educationalLevel)
          const edLevel = item.educationalLevel;
          if (Array.isArray(edLevel)) {
            edLevel.forEach((u: any) => {
              const clean = String(u).toLowerCase().trim();
              if (clean && !unidades.includes(clean)) unidades.push(clean);
            });
          } else if (typeof edLevel === 'string') {
            const clean = edLevel.toLowerCase().trim();
            if (clean && !unidades.includes(clean)) unidades.push(clean);
          }

          // Áreas de desarrollo (gameItem)
          const gItems = item.gameItem;
          if (Array.isArray(gItems)) {
            gItems.forEach((gi: any) => {
              const name = typeof gi === 'object' ? gi.name : String(gi);
              if (name) {
                const clean = name.toLowerCase().trim();
                if (clean && !areas.includes(clean)) areas.push(clean);
              }
            });
          }

          // Lugares (gameLocation)
          const gLocs = item.gameLocation;
          if (Array.isArray(gLocs)) {
            gLocs.forEach((gl: any) => {
              const name = typeof gl === 'object' ? gl.name : String(gl);
              if (name) {
                const clean = name.trim();
                if (clean && !lugares.includes(clean)) lugares.push(clean);
              }
            });
          }

          // Duración (timeRequired)
          if (item.timeRequired) {
            duracion = parseIsoDuration(String(item.timeRequired));
          }

          // Cantidad (numberOfPlayers)
          if (item.numberOfPlayers) {
            const nop = item.numberOfPlayers;
            let rawNop: any = '';
            if (typeof nop === 'object') {
              if (nop.minValue && nop.maxValue && nop.minValue !== nop.maxValue) {
                rawNop = `${nop.minValue} a ${nop.maxValue}`;
              } else if (nop.value) {
                rawNop = nop.value;
              } else if (nop.minValue) {
                rawNop = nop.minValue;
              }
            } else {
              rawNop = nop;
            }
            cantidad = normalizeCantidad(rawNop);
          }

          // Materiales (material)
          if (item.material) {
            if (Array.isArray(item.material)) {
              materiales = item.material.map((m: any) => String(m).trim()).filter(Boolean).join(', ');
            } else {
              materiales = String(item.material).trim();
            }
          }

          // Objetivos Generales (quest)
          if (item.quest) {
            if (typeof item.quest === 'object') {
              objetivos_generales = item.quest.description || item.quest.name || '';
            } else {
              objetivos_generales = String(item.quest);
            }
          }

          // Variaciones (workExample)
          if (item.workExample) {
            if (typeof item.workExample === 'object') {
              variaciones = item.workExample.description || item.workExample.name || '';
            } else {
              variaciones = String(item.workExample);
            }
          }

          // Recomendaciones (disambiguatingDescription)
          if (item.disambiguatingDescription) {
            recomendaciones = String(item.disambiguatingDescription).trim();
          }

          // Objetivos Educativos (educationalAlignment)
          if (Array.isArray(item.educationalAlignment)) {
            item.educationalAlignment.forEach((ea: any) => {
              if (typeof ea === 'object') {
                const t = ea.targetDescription || ea.targetName || '';
                const c = ea.description || '';
                if (t && !objetivos_educativos.some(oe => oe.texto === t)) {
                  objetivos_educativos.push({
                    texto: t,
                    texto_infantil: t,
                    texto_terminal: t,
                    como_se_cumple: c,
                    unidad: '',
                    area: '',
                  });
                }
              }
            });
          }

          // Categorías
          if (item.articleSection) {
            const sec = String(item.articleSection).toLowerCase().trim();
            const secSlug = sec.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\-]+/g, '-').replace(/^-+|-+$/g, '');
            if (secSlug && !categorias.includes(secSlug)) categorias.push(secSlug);
          }

          if (Array.isArray(item.about)) {
            item.about.forEach((ab: any) => {
              if (ab?.url && typeof ab.url === 'string') {
                const segs = ab.url.split('/').filter(Boolean);
                const last = segs[segs.length - 1];
                if (last && last !== 'blog' && !categorias.includes(last)) {
                  categorias.push(last);
                }
              }
            });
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
      contenido = formatTextToSemanticHtml(extracto);
    }
  }

  if (!titulo) {
    return null;
  }

  // 4. Intentar enriquecer los objetivos educativos con los datos de Supabase si existen
  if (objetivos_educativos.length > 0) {
    try {
      const textos = objetivos_educativos.map(o => o.texto).filter(Boolean);
      const { data: dbObjs } = await supabase
        .from('progresion_objetivos')
        .select('id, texto_infantil, texto_terminal, rango_edad, area:progresion_areas(nombre), unidad:unidades(nombre, colores)')
        .in('texto_infantil', textos);

      if (dbObjs && dbObjs.length > 0) {
        objetivos_educativos.forEach(obj => {
          const match = dbObjs.find(d => d.texto_infantil === obj.texto || d.texto_terminal === obj.texto);
          if (match) {
            obj.codigo = match.id;
            obj.rango_edad = match.rango_edad || '';
            obj.unidad = (match.unidad as any)?.nombre || '';
            obj.area = (match.area as any)?.nombre || '';
            obj.color = (match.unidad as any)?.colores?.primario || '#cb2733';
          }
        });
      }
    } catch {
      // Ignore enrichment errors
    }
  }

  return {
    schema_version: '1.0',
    exportado_desde: {
      nombre_grupo: grupo_origen,
      url_sitio: originalUrl,
      fecha_exportacion: new Date().toISOString(),
    },
    actividad: {
      titulo,
      slug: slug || 'actividad-importada',
      extracto,
      contenido_html: contenido,
      imagen_destacada: imagen,
      etiquetas,
      categorias_slugs: categorias,
      metadata: {
        unidades,
        areas_desarrollo: areas,
        duracion,
        cantidad,
        lugares,
        materiales,
        objetivos_generales,
        variaciones,
        recomendaciones,
        justificacion_areas: '',
        objetivos_educativos,
        descargas: [],
        origen_atribucion: {
          autor_nombre,
          grupo_origen,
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

    // 2.5 Si el origen es nuamana.cl y tenemos slug, consultar directamente la API pública de Supabase de NuaMana
    if (slug && (parsedUrl.hostname.includes('nuamana.cl') || targetUrl.includes('nuamana.cl'))) {
      try {
        const nuamanaUrl = `https://api-supabase.nuamana.cl/rest/v1/articulos?select=id,titulo,slug,extracto,contenido,imagen_destacada,etiquetas,metadata,created_at,articulo_categorias(categorias(id,nombre,slug)),articulo_objetivos_educativos(como_se_cumple,objetivo:progresion_objetivos(id,texto_infantil,texto_terminal,rango_edad,area:progresion_areas(nombre),unidad:unidades(nombre,colores)))&slug=eq.${encodeURIComponent(slug)}`;
        const nuamanaRes = await fetch(nuamanaUrl, {
          headers: {
            apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzgzMzEzMjU5LCJleHAiOjI1NzE3MTMyNTl9.B083YvjowlaTpg54mXJST6GEfWrtqX76ozdSutlWPSs',
            Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzgzMzEzMjU5LCJleHAiOjI1NzE3MTMyNTl9.B083YvjowlaTpg54mXJST6GEfWrtqX76ozdSutlWPSs',
            Accept: 'application/json',
          },
          next: { revalidate: 0 },
        });

        if (nuamanaRes.ok) {
          const rows = await nuamanaRes.json();
          if (Array.isArray(rows) && rows.length > 0) {
            const pkg = buildPackageFromArt(rows[0], 'https://nuamana.cl');
            return NextResponse.json(pkg);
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

    // Si es HTML, extraer datos exhaustivos mediante JSON-LD / OpenGraph
    const html = await directRes.text();
    const scrapedPkg = await extractPackageFromHtml(html, targetUrl.trim(), slug);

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
