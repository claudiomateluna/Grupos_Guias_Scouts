'use client'

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { outboxService } from '@/lib/outbox-service'
import type { ArticuloMetadata } from '@/types'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/error-utils'

interface DashModVincularArticuloProps {
  isOpen: boolean
  onClose: () => void
  propuestaId: string
  onSuccess: () => void
  unidadNombre?: string
}

interface ActividadListItem {
  id: string
  titulo: string
  extracto?: string | null
  imagen_destacada?: string | null
  metadata?: ArticuloMetadata | null
  articulo_categorias?: any[]
}

interface CategoriaFiltro {
  id: number
  nombre: string
  slug: string
}

const RAMAS_OPTIONS = [
  { key: 'todas', label: 'Todas las Unidades' },
  { key: 'bandada', label: 'Bandada / Golondrinas' },
  { key: 'manada', label: 'Manada / Lobatos' },
  { key: 'compania', label: 'Compañía / Guías' },
  { key: 'tropa', label: 'Tropa / Scouts' },
  { key: 'avanzada', label: 'Avanzada / Pioneros' },
  { key: 'clan', label: 'Clan / Caminantes' },
]

const AREAS = ['Corporalidad', 'Creatividad', 'Carácter', 'Afectividad', 'Sociabilidad', 'Espiritualidad']

function getBranchCanonical(name?: string): string {
  if (!name) return ''
  const s = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
  if (s.includes('bandada') || s.includes('golondrina')) return 'bandada'
  if (s.includes('manada') || s.includes('lobato') || s.includes('lobezna')) return 'manada'
  if (s.includes('compania') || s.includes('guia')) return 'compania'
  if (s.includes('tropa') || s.includes('scout')) return 'tropa'
  if (s.includes('avanzada') || s.includes('pionero') || s.includes('pionera')) return 'avanzada'
  if (s.includes('clan') || s.includes('caminante') || s.includes('rover')) return 'clan'
  return s
}

function normalizeStr(str: string): string {
  if (!str) return ''
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export default function DashModVincularArticulo({
  isOpen,
  onClose,
  propuestaId,
  onSuccess,
  unidadNombre,
}: DashModVincularArticuloProps) {
  const [actividades, setActividades] = useState<ActividadListItem[]>([])
  const [categoriasList, setCategoriasList] = useState<CategoriaFiltro[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedArticuloId, setSelectedArticuloId] = useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedArea, setSelectedArea] = useState('')
  const [selectedRama, setSelectedRama] = useState('todas')
  const [selectedCatId, setSelectedCatId] = useState('')

  // Preseleccionar la rama según la unidad del ciclo al abrir
  useEffect(() => {
    if (isOpen) {
      const canon = getBranchCanonical(unidadNombre)
      setSelectedRama(canon || 'todas')
      setSearchTerm('')
      setSelectedArea('')
      setSelectedCatId('')
      setSelectedArticuloId(null)
      fetchActividades()
    }
  }, [isOpen, unidadNombre])

  const fetchActividades = async () => {
    setLoading(true)
    try {
      // 1. Obtener categorías de actividades (Actividades, Dinámicas, Juegos, Talleres, etc.)
      const { data: allCats } = await supabase
        .from('categorias')
        .select('id, nombre, slug, parent_id')

      const catRoot = allCats?.find(
        (c) => c.slug === 'actividades' || c.nombre?.toLowerCase().includes('actividad')
      )
      const rootId = catRoot?.id || 1

      const catActividadesList = (allCats || []).filter(
        (c) =>
          c.id === rootId ||
          c.parent_id === rootId ||
          ['actividades', 'dinamicas', 'juegos', 'juegos-democraticos', 'juegos-nocturnos', 'talleres'].includes(c.slug)
      )

      setCategoriasList(
        catActividadesList.map((c) => ({ id: c.id, nombre: c.nombre, slug: c.slug }))
      )

      const actCatIds = catActividadesList.map((c) => c.id)

      // 2. Consultar artículos publicados con sus categorías
      const { data: arts, error: artsErr } = await supabase
        .from('articulos')
        .select(`
          id,
          titulo,
          extracto,
          imagen_destacada,
          metadata,
          articulo_categorias (
            categoria_id,
            categorias (
              id,
              nombre,
              slug
            )
          )
        `)
        .eq('estado', 'publicado')
        .order('created_at', { ascending: false })

      if (artsErr) throw artsErr

      // Filtrar artículos que pertenezcan al menos a una categoría de actividades
      // o que en su metadata declaren ser una actividad (unidades, materiales, duracion, etc.)
      const validArts = (arts || []).filter((art: any) => {
        const catIds = (art.articulo_categorias || []).map((ac: any) => ac.categoria_id)
        const hasActCat = catIds.some((cid: number) => actCatIds.includes(cid))
        const hasMetaAct = !!(
          art.metadata &&
          (art.metadata.unidades || art.metadata.duracion || art.metadata.materiales || art.metadata.objetivos_educativos)
        )
        return hasActCat || hasMetaAct
      })

      setActividades((validArts as unknown) as ActividadListItem[])
    } catch (err) {
      console.error('Error fetching actividades:', err)
      toast.error('Error al cargar actividades: ' + getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Extraer ramas scouts canónicas a las que pertenece un artículo
  const getArtBranches = (art: ActividadListItem): string[] => {
    const meta = (art.metadata || {}) as Record<string, any>
    const branches = new Set<string>()

    // Desde metadata.unidades
    if (Array.isArray(meta.unidades)) {
      meta.unidades.forEach((u: any) => {
        const b = getBranchCanonical(String(u))
        if (b) branches.add(b)
      })
    } else if (meta.unidad) {
      const b = getBranchCanonical(String(meta.unidad))
      if (b) branches.add(b)
    }

    // Desde metadata.objetivos_educativos
    if (Array.isArray(meta.objetivos_educativos)) {
      meta.objetivos_educativos.forEach((o: any) => {
        if (o && o.unidad) {
          const b = getBranchCanonical(String(o.unidad))
          if (b) branches.add(b)
        }
      })
    }

    return Array.from(branches)
  }

  // Extraer áreas de desarrollo asociadas al artículo
  const getArtAreas = (art: ActividadListItem): string[] => {
    const meta = (art.metadata || {}) as Record<string, any>
    const objs = (meta.objetivos_educativos || []) as any[]
    const areasDeObjs = objs.map((o) => (typeof o?.area === 'object' ? o.area?.nombre : o?.area))

    const rawAreas = [
      ...areasDeObjs,
      ...(Array.isArray(meta.areas) ? meta.areas : [meta.areas]),
      ...(Array.isArray(meta.areas_desarrollo) ? meta.areas_desarrollo : [meta.areas_desarrollo]),
    ].filter(Boolean)

    return Array.from(new Set(rawAreas.map((a) => String(a).trim())))
  }

  // Filtrado reactivo en el cliente
  const filteredActividades = useMemo(() => {
    return actividades.filter((art) => {
      // 1. Término de búsqueda
      const term = searchTerm.toLowerCase().trim()
      const matchSearch =
        !term ||
        art.titulo.toLowerCase().includes(term) ||
        (art.extracto && art.extracto.toLowerCase().includes(term))

      if (!matchSearch) return false

      // 2. Filtro por Rama / Unidad
      if (selectedRama && selectedRama !== 'todas') {
        const artBranches = getArtBranches(art)
        // Si el artículo no especifica unidades, es transversal; de lo contrario debe incluir la rama
        if (artBranches.length > 0 && !artBranches.includes(selectedRama)) {
          return false
        }
      }

      // 3. Filtro por Categoría específica (ej: Dinámicas)
      if (selectedCatId) {
        const targetId = parseInt(selectedCatId, 10)
        const artCatIds = (art.articulo_categorias || []).map((ac: any) => ac.categoria_id)
        if (!artCatIds.includes(targetId)) {
          return false
        }
      }

      // 4. Filtro por Área de Desarrollo
      if (selectedArea) {
        const normSelected = normalizeStr(selectedArea)
        const artAreas = getArtAreas(art).map(normalizeStr)
        if (!artAreas.some((a) => a === normSelected)) {
          return false
        }
      }

      return true
    })
  }, [actividades, searchTerm, selectedRama, selectedCatId, selectedArea])

  const handleVincular = async () => {
    if (!selectedArticuloId) {
      toast.warning('Selecciona una actividad de la lista.')
      return
    }

    setSaving(true)
    try {
      if (navigator.onLine) {
        const { error } = await supabase
          .from('ciclo_propuestas')
          .update({ articulo_id: selectedArticuloId })
          .eq('id', propuestaId)

        if (error) throw error
      } else {
        await outboxService.enqueue('ciclo_propuestas', 'UPDATE', {
          id: propuestaId,
          articulo_id: selectedArticuloId,
        })
      }

      toast.success('Ficha vinculada correctamente')
      onSuccess()
      onClose()
    } catch (err: unknown) {
      console.error('Error vinculando:', err)
      toast.error('Error al vincular: ' + getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleLimpiarFiltros = () => {
    setSearchTerm('')
    setSelectedRama('todas')
    setSelectedCatId('')
    setSelectedArea('')
  }

  const hayFiltrosActivos =
    searchTerm !== '' || selectedRama !== 'todas' || selectedCatId !== '' || selectedArea !== ''

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[130] flex items-center justify-center p-2 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-4xl rounded-[1rem] p-4 md:p-6 shadow-2xl overflow-y-auto max-h-[92vh] flex flex-col gap-4">
        {/* Header */}
        <div className="flex justify-between items-start border-b dark:border-pdclr13 pb-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-black font-display uppercase text-pclr6 tracking-tighter">
              📝 Vincular Ficha de Planificación
            </h2>
            <p className="text-sm opacity-60 font-medium italic mt-1">
              Asocia esta propuesta a una Ficha de Actividad existente en el sistema.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-2xl opacity-40 hover:opacity-100 transition-all cursor-pointer p-1"
            title="Cerrar modal"
          >
            ✕
          </button>
        </div>

        {/* Banner redactar nueva ficha */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-pclr10 dark:bg-pdclr10 p-3.5 rounded-2xl border border-pclr14 dark:border-pdclr14 gap-2">
          <p className="text-sm font-bold text-pclr4 dark:text-pdclr4">
            ¿Aún no has diseñado la ficha técnica de esta actividad?
          </p>
          <a
            href="/blog/crear"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-pclr6 text-pclr12 text-xs font-black uppercase rounded-xl hover:brightness-110 transition-all shadow-md tracking-widest shrink-0"
          >
            ✍️ Redactar Nueva Ficha
          </a>
        </div>

        {/* Panel de Filtros */}
        <div className="bg-pclr3 dark:bg-pdclr3 p-3 rounded-2xl border border-pclr13 dark:border-pdclr13 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {/* Buscador */}
            <div className="relative">
              <input
                type="text"
                placeholder="🔍 Buscar por nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-2.5 pl-3 rounded-xl border bg-pclr1 dark:bg-pdclr1 font-bold text-sm focus:ring-2 ring-clr6 outline-none transition-all"
              />
            </div>

            {/* Selector de Unidad / Rama */}
            <div className="relative">
              <select
                value={selectedRama}
                onChange={(e) => setSelectedRama(e.target.value)}
                className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 font-bold text-xs uppercase tracking-wider focus:ring-2 ring-clr6 outline-none transition-all"
              >
                {RAMAS_OPTIONS.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Selector de Categoría (Dinámicas, Juegos, etc.) */}
            <div className="relative">
              <select
                value={selectedCatId}
                onChange={(e) => setSelectedCatId(e.target.value)}
                className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 font-bold text-xs uppercase tracking-wider focus:ring-2 ring-clr6 outline-none transition-all"
              >
                <option value="">Todas las Categorías</option>
                {categoriasList.map((c) => (
                  <option key={c.id} value={c.id.toString()}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* Selector de Área de Desarrollo */}
            <div className="relative">
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="w-full p-2.5 rounded-xl border bg-pclr1 dark:bg-pdclr1 font-bold text-xs uppercase tracking-wider focus:ring-2 ring-clr6 outline-none transition-all"
              >
                <option value="">Todas las Áreas</option>
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Resumen de resultados y reset de filtros */}
          <div className="flex items-center justify-between px-1 text-xs text-pclr4 dark:text-pdclr4 font-medium">
            <span>
              Mostrando <strong>{filteredActividades.length}</strong> de {actividades.length} actividades disponibles
            </span>
            {hayFiltrosActivos && (
              <button
                type="button"
                onClick={handleLimpiarFiltros}
                className="text-pclr6 hover:underline font-bold uppercase cursor-pointer"
              >
                Restablecer Filtros
              </button>
            )}
          </div>
        </div>

        {/* Lista de Actividades */}
        {loading ? (
          <div className="py-16 text-center animate-pulse uppercase tracking-widest text-sm text-pclr4 dark:text-pdclr4 font-bold">
            ⌛ Buscando actividades en la biblioteca...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
            {filteredActividades.length > 0 ? (
              filteredActividades.map((art) => {
                const isSelected = selectedArticuloId === art.id
                const branches = getArtBranches(art)
                const cats = (art.articulo_categorias || [])
                  .map((ac: any) => {
                    const c = Array.isArray(ac.categorias) ? ac.categorias[0] : ac.categorias
                    return c?.nombre
                  })
                  .filter(Boolean)

                return (
                  <div
                    key={art.id}
                    onClick={() => setSelectedArticuloId(art.id)}
                    className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'border-pclr6 bg-pclr6/10 shadow-md scale-[1.01]'
                        : 'border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 hover:border-pclr6'
                    }`}
                  >
                    <div className="flex gap-3">
                      {art.imagen_destacada ? (
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-gray-100 dark:bg-zinc-800">
                          <img
                            src={art.imagen_destacada}
                            className="w-full h-full object-cover"
                            alt={art.titulo}
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-pclr1 dark:bg-pdclr1 flex items-center justify-center shrink-0 border border-pclr13 dark:border-pdclr13">
                          <span className="text-2xl">📋</span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {cats.slice(0, 2).map((c, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-pclr1 dark:bg-pdclr1 text-[0.7em] font-black uppercase tracking-wider text-pclr6"
                            >
                              {c}
                            </span>
                          ))}
                          {branches.map((b, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded-md bg-pclr13 dark:bg-pdclr13 text-[0.68em] font-bold uppercase tracking-wider opacity-80"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                        <h4 className="font-bold uppercase text-[0.95em] leading-tight text-pclr4 dark:text-pdclr4 truncate">
                          {art.titulo}
                        </h4>
                        <p className="text-[0.78em] opacity-60 italic line-clamp-2 mt-1">
                          {art.extracto || 'Sin extracto disponible.'}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="text-center pt-1 border-t border-pclr6/20">
                        <span className="px-3 py-0.5 bg-pclr6 text-pclr12 text-[10px] font-black uppercase rounded-full tracking-widest shadow-sm inline-block">
                          ✓ Seleccionada
                        </span>
                      </div>
                    )}
                  </div>
                )
              })
            ) : (
              <div className="col-span-2 py-16 text-center border-2 border-dashed border-pclr13 dark:border-pdclr13 rounded-2xl opacity-60 space-y-2">
                <span className="text-4xl block">🔍</span>
                <p className="text-base font-black uppercase text-pclr4 dark:text-pdclr4">
                  No se encontraron actividades con los filtros actuales
                </p>
                <p className="text-xs italic text-pclr4 dark:text-pdclr4">
                  Prueba cambiando la unidad, categoría o eliminando el término de búsqueda.
                </p>
                {hayFiltrosActivos && (
                  <button
                    type="button"
                    onClick={handleLimpiarFiltros}
                    className="mt-2 px-4 py-1.5 rounded-xl bg-pclr6 text-pclr12 text-xs font-black uppercase tracking-wider hover:brightness-110 cursor-pointer"
                  >
                    Ver todas las actividades ({actividades.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Botones de acción */}
        <div className="flex gap-3 pt-3 border-t dark:border-pdclr13">
          <button
            type="button"
            onClick={handleVincular}
            disabled={saving || !selectedArticuloId}
            className="flex-1 py-4 bg-pclr6 text-pclr12 font-black font-display uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-widest disabled:opacity-50 cursor-pointer"
          >
            {saving ? '⌛ Guardando...' : '🔗 Vincular Ficha'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr7 rounded-2xl font-bold uppercase tracking-widest hover:brightness-95 cursor-pointer text-sm"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
