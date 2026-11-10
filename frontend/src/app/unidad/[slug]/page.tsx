import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import { JsonLd } from '@/components/json-ld'
import { supabase } from '@/lib/supabase'
import ClanCustomContent from '@/components/unidades/clan'
import ManadaCustomContent from '@/components/unidades/manada'
import CompaniaCustomContent from '@/components/unidades/compania'
import TropaCustomContent from '@/components/unidades/tropa'
import AvanzadaCustomContent from '@/components/unidades/avanzada'
import BandadaCustomContent from '@/components/unidades/bandada'

interface PageProps {
  params: Promise<{ slug: string }>
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

// Generar parámetros estáticos para SSG (Static Site Generation)
export async function generateStaticParams() {
  return [
    { slug: 'bandada' },
    { slug: 'manada' },
    { slug: 'compania' },
    { slug: 'tropa' },
    { slug: 'avanzada' },
    { slug: 'clan' }
  ]
}

export const UNIT_ICONS: Record<string, string> = {
  bandada: '/images/logos/iconos_golondrinas.svg',
  manada: '/images/logos/iconos_lobatos.svg',
  compania: '/images/logos/iconos_guias.svg',
  tropa: '/images/logos/iconos_scouts.svg',
  avanzada: '/images/logos/iconos_pioneres.svg',
  clan: '/images/logos/iconos_caminantes.svg',
}

// Generar metadatos dinámicos para SEO
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const unit = await getUnitBySlugOrId(slug)

  if (!unit) return {}

  const unitIcons: Record<string, string> = UNIT_ICONS

  return {
    title: `${unit.nombre} ${unit.nombre_unidad ? `"${unit.nombre_unidad}"` : ''} - Guías y Scouts Nua Mana`,
    description: `${unit.descripcion}. Conoce más sobre la propuesta pedagógica, actividades y desafíos de la unidad.`,
    openGraph: {
      title: `${unit.nombre} ${unit.nombre_unidad ? `"${unit.nombre_unidad}"` : ''} - Guías y Scouts Nua Mana`,
      description: `${unit.descripcion}. Conoce más sobre la propuesta pedagógica, actividades y desafíos de la unidad.`,
      images: unitIcons[slug] ? [{ url: unitIcons[slug], width: 1200, height: 630 }] : undefined,
      type: 'website',
    },
  }
}

async function getUnitBySlugOrId(slug: string) {
  const cleanSlug = slug.toLowerCase().trim();
  let { data: unit } = await supabase
    .from('unidades')
    .select('*')
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (!unit) {
    const map: { [key: string]: number } = {
      manada: 1,
      compania: 2,
      tropa: 3,
      avanzada: 4,
      clan: 5,
      bandada: 6,
    };
    const id = map[cleanSlug] || (Number.isInteger(Number(cleanSlug)) ? Number(cleanSlug) : null);
    if (id) {
      const res = await supabase.from('unidades').select('*').eq('id', id).maybeSingle();
      unit = res.data;
    }
  }

  return unit;
}

const detailedDescriptions: { [key: number]: string } = {
  1: "La Manada de Lobatos es la primera etapa del camino scout. Aquí, niños y niñas de 7 a 11 años viven la fantasía del 'Libro de las Tierras Vírgenes' (Mowgli). Aprenden a convivir en el Pueblo Libre, guiados por Akela, Baloo y Bagheera, bajo el lema 'Siempre Mejor'. A través de juegos, talleres y el contact con la naturaleza, los lobatos desarrollan su carácter, afectividad y sociabilidad, aprendiendo el valor de la buena acción diaria.",
  2: "La Compañía de Guías reúne a jóvenes de 11 a 15 años que se organizan en Patrullas para vivir grandes aventuras al aire libre. Guiadas por el espíritu del Escultismo, desarrollan su autonomía, liderazgo y trabajo en equipo, preparándose para ser ciudadanas activas bajo el lema 'Siempre Listas'. El sistema de patrulla les permite asumir responsabilidades reales, tomar decisiones democráticas y planificar sus propias excursiones y proyectos.",
  3: "La Tropa de Scouts es el espacio para jóvenes de 11 a 15 años donde la vida en patrulla cobra todo su sentido. A través de campamentos, excursiones, técnicas de supervivencia y especialidades, cada scout descubre su potencial y se compromete a dejar el mundo en mejores condiciones de cómo lo encontró, bajo el lema 'Siempre Listos'. La vida al aire libre es su principal aula, donde aprenden civismo, cabuyería, orientación y primeros auxilios.",
  4: "La Avanzada de Pioneros reúne a jóvenes de 15 a 17 años en la Comunidad de Pioneros. Es una etapa de grandes desafíos, proyectos colectivos ('Aventuras') y exploración de competencias. Los pioneros definen su propio rumbo, debaten ideas y construyen su identidad bajo el lema 'Siempre Adelante'. En esta unidad, las especialidades tradicionales se transforman en Competencias en 7 rumbos clave, impulsando el liderazgo juvenil y la participación comunitaria.",
  5: "El Clan de Caminantes (o Rovers) es la etapa terminal para jóvenes de 17 a 20 años. Los caminantes se preparan para la vida adulta remando su propia canoa. A través de proyectos de servicio comunitario, metas personales y un profundo compromiso social, emprenden el viaje hacia 'La Partida' bajo el lema 'Servir'. Su progresión se basa en proyectos individuales de 12 pasos y una agenda personal de objetivos a 6 meses para forjar ciudadanos conscientes y comprometidos.",
  6: "La Bandada de Golondrinas reúne a niñas de 7 a 11 años que despliegan sus alas viviendo el marco simbólico de Antú y Solsiré. En nidos y seisenas, aprenden jugando y descubriendo el mundo con alegría y servicio, bajo el lema 'Siempre Mejor'."
}

export default async function UnidadPage({ params }: PageProps) {
  const { slug } = await params
  const unit = await getUnitBySlugOrId(slug)

  if (!unit) return notFound()

  // Parsear colores de la unidad (primario, secundario, fondos y degradado del hero)
  const colors = (typeof unit.colores === 'string' ? JSON.parse(unit.colores) : unit.colores) || { primario: '#001558', secundario: '#1b1b1b' }
  const primario = colors.primario || '#001558'
  const secundario = colors.secundario || '#1b1b1b'
  const fondo = colors.fondo || null
  const fondoOscuro = colors.fondo_oscuro || null
  const heroFrom = colors.hero_gradient_from || 'var(--clr2)'
  const heroVia = colors.hero_gradient_via || 'var(--clr2)'
  const heroTo = colors.hero_gradient_to || (fondo ? fondo : 'var(--clr7)')

  // Colores adicionales de unidad (bordes, tabs, tarjetas, textos y hero)
  const borde = colors.borde || null
  const bordeOscuro = colors.borde_oscuro || null
  const tabInactivoBg = colors.tab_inactivo_bg || null
  const tabInactivoBgOscuro = colors.tab_inactivo_bg_oscuro || null
  const tabHoverBg = colors.tab_hover_bg || null
  const tabHoverBgOscuro = colors.tab_hover_bg_oscuro || null
  const heroDescTexto = colors.hero_desc_texto || null
  const heroDescTextoOscuro = colors.hero_desc_texto_oscuro || null
  const tarjetaBg = colors.tarjeta_bg || null
  const tarjetaBgOscuro = colors.tarjeta_bg_oscuro || null
  const tarjetaBBg = colors.tarjeta_b_bg || null
  const tarjetaBBgOscuro = colors.tarjeta_b_bg_oscuro || null
  const texto = colors.texto || null
  const textoOscuro = colors.texto_oscuro || null

  // 2. Obtener categorías para resolver las rutas jerárquicas del blog
  const { data: allCats } = await supabase.from('categorias').select('*')
  const cats = allCats || []

  const buildCatPathSlugs = (catId: number): string[] => {
    const cat = cats.find(c => c.id === catId)
    if (!cat) return []
    return cat.parent_id ? [...buildCatPathSlugs(cat.parent_id), cat.slug] : [cat.slug]
  }

  // 3. Obtener artículos del blog con sus categorías vinculadas
  const { data: articles } = await supabase
    .from('articulos')
    .select('*, articulo_categorias(categoria_id, categorias(id, nombre, slug, parent_id))')
    .eq('estado', 'publicado')
    .order('created_at', { ascending: false })

  // 4. Filtrar en memoria por la unidad especificada en el array metadata->unidades
  const slugQuery = slug === 'compania' ? 'compania' : slug
  const filteredArticles = articles?.filter(art => {
    const unidades = art.metadata?.unidades
    if (Array.isArray(unidades)) {
      return unidades.some((u: string) => {
        const normalized = u.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        const target = slugQuery.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        return normalized === target
      })
    }
    return false
  }).slice(0, 6) || []

  // 5. Procesar las URLs de los artículos utilizando la lógica jerárquica del blog
  const processedArticles = filteredArticles.map(post => {
    const linkedCats = post.articulo_categorias?.map((ac: { categorias?: unknown }) => ac.categorias).filter(Boolean) || []
    const sortedCats = [...linkedCats].sort((a, b) => buildCatPathSlugs(b.id).length - buildCatPathSlugs(a.id).length)
    const mainCat = sortedCats[0]
    const path = mainCat ? `${buildCatPathSlugs(mainCat.id).join('/')}/${post.slug}` : `general/${post.slug}`
    return { ...post, path }
  })

  // 6. Obtener objetivos educativos (objetivos terminales o infantiles) para la unidad activa
  let unitObjectives: any[] = []
  if (slug === 'clan' || slug === 'manada' || slug === 'compania' || slug === 'tropa' || slug === 'avanzada' || slug === 'bandada') {
    const { data: objs } = await supabase
      .from('progresion_objetivos')
      .select('id, area_id, texto_infantil, texto_terminal')
      .eq('unidad_id', unit.id)
      .order('area_id')
    
    unitObjectives = objs || []
  }

  return (
    <div className="unit-page-bg text-clr2 dark:text-dclr2 min-h-screen flex flex-col transition-colors duration-300">
      {/* Estilos dinámicos y variables CSS para la Unidad (Modo Claro y Oscuro) */}
      <style>{`
        :root {
          --u-fondo: ${fondo || 'var(--clr1)'};
          --u-borde: ${borde || 'var(--clr7)'};
          --u-tab-bg: ${tabInactivoBg || 'var(--clr7)'};
          --u-tab-hover: ${tabHoverBg || 'var(--clr8)'};
          --u-hero-desc: ${heroDescTexto || 'var(--clr3)'};
          --u-card-bg: ${tarjetaBg || 'var(--clr1)'};
          --u-card-b-bg: ${tarjetaBBg || 'var(--clr7)'};
          --u-texto: ${texto || 'var(--clr2)'};
        }
        html.dark, .dark {
          --u-fondo: ${fondoOscuro || 'var(--dclr1)'};
          --u-borde: ${bordeOscuro || 'var(--dclr7)'};
          --u-tab-bg: ${tabInactivoBgOscuro || 'var(--dclr7)'};
          --u-tab-hover: ${tabHoverBgOscuro || 'var(--dclr8)'};
          --u-hero-desc: ${heroDescTextoOscuro || 'var(--dclr3)'};
          --u-card-bg: ${tarjetaBgOscuro || 'var(--dclr1)'};
          --u-card-b-bg: ${tarjetaBBgOscuro || 'var(--dclr7)'};
          --u-texto: ${textoOscuro || 'var(--dclr2)'};
        }
        .unit-page-bg {
          background-color: var(--u-fondo) !important;
        }
        .unit-card {
          background-color: var(--u-card-bg) !important;
          border-color: var(--u-borde) !important;
          color: var(--u-texto) !important;
        }
        .unit-card-b {
          background-color: var(--u-card-b-bg) !important;
          border-color: var(--u-borde) !important;
          color: var(--u-texto) !important;
        }
        .unit-border {
          border-color: var(--u-borde) !important;
        }
        .unit-text {
          color: var(--u-texto) !important;
        }
        .unit-hero-desc {
          color: var(--u-hero-desc) !important;
        }
        .unit-tab-inactive {
          background-color: var(--u-tab-bg) !important;
          border-color: var(--u-borde) !important;
        }
        .unit-tab-inactive:hover {
          background-color: var(--u-tab-hover) !important;
        }
      `}</style>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Inicio', 'item': 'https://nuamana.cl' },
          { '@type': 'ListItem', 'position': 2, 'name': 'Unidades', 'item': 'https://nuamana.cl/unidad' },
          { '@type': 'ListItem', 'position': 3, 'name': unit.nombre },
        ],
      }} />
      <Header />
      
      {/* Sección Hero / Bandera Full-Screen */}
      <section className="relative w-full h-screen min-h-[700px] overflow-hidden bg-clr4">
        {/* Fondo Base (Igual al inicio) */}
        <div 
          className="absolute inset-0 bg-cover bg-bottom bg-no-repeat blur-xs"
          style={{ backgroundImage: "url('/images/inicio/fondo.webp')" }}
        />

        {/* Imagen de la Bandera encima del fondo */}
        <img 
          src={unit.bandera_url || "/images/unidades/bandera_grupo.webp"} 
          alt={`Bandera de ${unit.nombre}`}
          className="absolute inset-0 w-full h-full object-cover scale-140 md:scale-105 object-top md:object-center z-1" 
        />

        {/* Gradiente y Overlay Personalizable */}
        <div
          className="absolute inset-0 z-2 transition-colors duration-300"
          style={{
            background: `linear-gradient(to bottom, ${heroFrom}, ${heroVia}, ${heroTo})`
          }}
        />

        {/* Contenido centrado absolutamente */}
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center text-clr1 w-full">
            {/* Columna 1: Logo de la Unidad */}
            <div className="md:col-span-4 flex justify-center">
              <div 
                className="w-48 h-48 md:w-64 md:h-64 rounded-full backdrop-blur-md border-4 p-6 shadow-2xl flex items-center justify-center transform hover:rotate-6 transition-transform duration-500"
                style={{ 
                  backgroundColor: fondo || '#fcfbf9',
                  borderColor: primario,
                  boxShadow: `0 0 0 4px ${secundario === '#FFFFFF' ? `${primario}33` : secundario}, 0 20px 25px -5px rgba(0, 0, 0, 0.4)`
                }}
              >
                <img 
                  src={unit.logo_unidad_url || unit.logo_rama_url || unit.simbolo_url || UNIT_ICONS[unit.rama] || UNIT_ICONS[slug] || "/images/logos/LogoColor.svg"} 
                  alt={`Logo de ${unit.nombre}`}
                  className="w-full h-full object-contain filter drop-shadow-xl" 
                />
              </div>
            </div>

            {/* Columna 2: Nombre y Descripción Corta */}
            <div className="md:col-span-8 text-center md:text-left space-y-4">
              <span 
                className="text-[1.1em] font-bold uppercase tracking-widest px-4 py-1 rounded-tl-xl rounded-tr-xl inline-block backdrop-blur-sm border border-2 shadow-sm mb-[-2px]"
                style={{ 
                  color: primario, 
                  backgroundColor: secundario,
                  borderColor: `${secundario}80`
                }}
              >
                {unit.nombre} {unit.rango_edad ? `(${unit.rango_edad})` : ''} {unit.lema ? `• ${unit.lema}` : ''}
              </span>
              <h1 className="text-[2.5em] md:text-[4.5em] font-bold px-4 pt-4 pb-1 rounded-bl-3xl rounded-br-3xl rounded-tr-3xl uppercase tracking-tighter leading-none text-clr1 drop-shadow-lg font-inika"
                style={{ 
                  color: secundario,
                  backgroundColor: primario,
                }}
              >
                {unit.nombre_unidad || unit.nombre}
              </h1>
              <p className="unit-hero-desc text-[1em] md:text-[1.25em] text-center md:text-right font-bold leading-relaxed max-w-2xl drop-shadow">
                {unit.descripcion}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sección Fuera del Full-Screen */}
      <section className="unit-page-bg unit-border py-20 relative z-10 border-t transition-colors duration-300">
        <div className="max-w-5xl mx-auto px-6 space-y-20">
          {/* Descripción Detallada */}
          <div className="space-y-6">
            <div className="p-1 rounded-[1rem] shadow-sm hover:shadow-xl" style={{ backgroundColor: secundario }}>
              <h2 className="text-[2em] font-black uppercase tracking-tight flex items-center gap-3">
                <span className="w-2.5 h-8 rounded-full inline-block" style={{ backgroundColor: primario }} />
                <span style={{ color: primario }}>Nuestra {unit.nombre} </span>
              </h2>
            </div>

            {unit.descripcion_larga && (
              <p className="unit-card text-[1.15em] leading-relaxed whitespace-pre-line font-medium p-6 rounded-2xl border shadow-sm">
                {unit.descripcion_larga}
              </p>
            )}

            {unit.rama === 'bandada' || slug === 'bandada' ? (
              <BandadaCustomContent
                objectives={unitObjectives}
                cicloData={unit.ciclo_data}
                simbolosData={unit.simbolos_data}
                primario={primario}
                secundario={secundario}
              />
            ) : unit.rama === 'clan' || slug === 'clan' ? (
              <ClanCustomContent
                objectives={unitObjectives}
                nombreUnidad={unit.nombre_unidad}
                cicloData={unit.ciclo_data}
                simbolosData={unit.simbolos_data}
              />
            ) : unit.rama === 'manada' || slug === 'manada' ? (
              <ManadaCustomContent
                objectives={unitObjectives}
                cicloData={unit.ciclo_data}
                simbolosData={unit.simbolos_data}
              />
            ) : unit.rama === 'compania' || slug === 'compania' ? (
              <CompaniaCustomContent
                objectives={unitObjectives}
                cicloData={unit.ciclo_data}
                simbolosData={unit.simbolos_data}
              />
            ) : unit.rama === 'tropa' || slug === 'tropa' ? (
              <TropaCustomContent
                objectives={unitObjectives}
                nombreUnidad={unit.nombre_unidad}
                cicloData={unit.ciclo_data}
                simbolosData={unit.simbolos_data}
              />
            ) : unit.rama === 'avanzada' || slug === 'avanzada' ? (
              <AvanzadaCustomContent
                objectives={unitObjectives}
                cicloData={unit.ciclo_data}
                simbolosData={unit.simbolos_data}
              />
            ) : (
              <p className="text-[1.15em] text-clr2 dark:text-dclr2 leading-relaxed whitespace-pre-line font-medium">
                {unit.descripcion_larga || detailedDescriptions[unit.id] || unit.descripcion}
              </p>
            )}
          </div>

          {/* Muestra de Actividades (Artículos) */}
          <div className="space-y-8">
            <div className="p-1 rounded-[1rem] shadow-sm border-b unit-border flex items-center gap-3" style={{ backgroundColor: primario }}>
              <span className="w-2.5 h-8 rounded-full inline-block" style={{ backgroundColor: secundario }} />
              <div>
                <h2 className="text-[2em] font-black uppercase tracking-tight text-clr2 dark:text-dclr2 leading-none"
                  style={{ color: secundario }}>
                  Actividades y Vida en la {unit.nombre}
                </h2>
                <p className="text-[0.9em] text-clr3 dark:text-dclr3 font-medium mt-1"style={{ color: secundario }}>
                  Explora las bitácoras, dinámicas e historias de la {unit.nombre} {unit.nombre_unidad || unit.nombre}.
                </p>
              </div>
            </div>

            {processedArticles.length === 0 ? (
              <div className="p-12 rounded-3xl unit-card-b border unit-border text-center">
                <span className="text-4xl mb-2 block">🎒</span>
                <p className="text-clr3 dark:text-dclr3 font-bold">Aún no hay actividades publicadas para esta unidad.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {processedArticles.map(art => {
                  const imgUrl = art.metadata?.imagen_destacada_url || "/images/especialidades/generico.svg"
                  return (
                    <a 
                      key={art.id} 
                      href={`/blog/${art.path}`}
                      className="group rounded-3xl unit-card border unit-border hover:border-clr3 dark:hover:border-clr1 overflow-hidden shadow-sm hover:shadow-xl hover:scale-[1.01] transition-all flex flex-col justify-between border-l-[6px]"
                      style={{ borderLeftColor: primario }}
                    >
                      <div>
                        <div className="h-48 w-full overflow-hidden relative">
                          <img 
                            src={imgUrl} 
                            alt={art.titulo} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="p-5 space-y-3">
                          <h4 className="font-bold text-[1.25em] text-clr2 dark:text-dclr2 group-hover:text-clr2 dark:group-hover:text-clr3 line-clamp-2 leading-tight uppercase">
                            {art.titulo}
                          </h4>
                          <p className="text-[0.95em] text-clr2 dark:text-dclr2 line-clamp-3 leading-relaxed font-body italic">
                            {art.extracto || "Sin descripción disponible."}
                          </p>
                        </div>
                      </div>
                      <div className="p-5 pt-0 flex justify-end">
                        <span 
                          className="text-[0.8em] p-1 rounded-full font-bold uppercase tracking-wider group-hover:translate-x-1 transition-transform duration-300" 
                          style={{ backgroundColor: primario, color: secundario }}
                        >
                          Leer Más →
                        </span>
                      </div>
                    </a>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
