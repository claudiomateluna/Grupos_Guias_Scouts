'use client'

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import type {
  CampamentoPreparacion,
  CotizacionBusItem,
  CotizacionLugarItem,
  InspeccionBusData
} from '@/types/campamento-preparacion'
import { calcularPresupuestoGlobal } from '@/utils/campamento-presupuesto-global'
import { db } from '@/lib/db'
import { supabase } from '@/lib/supabase'
import { useDashboardContext } from '@/contexts/DashboardContext'
import { Rol, hasRole, isAdmin, isDirectivaPadres, isDirectivo } from '@/lib/roles'

export interface JefaturaResponsable {
  id: string
  nombre_completo: string
  rol_nombre: 'Dirigente' | 'Guiadora'
}

export const FALLBACK_JEFATURAS: JefaturaResponsable[] = [
  { id: 'jef-rodrigo', nombre_completo: 'Rodrigo Silva', rol_nombre: 'Dirigente' },
  { id: 'jef-mariana', nombre_completo: 'Mariana Fuentes', rol_nombre: 'Guiadora' },
  { id: 'jef-claudio', nombre_completo: 'Claudio Morales', rol_nombre: 'Dirigente' }
]

export interface NuevoCampamentoInput {
  nombre: string
  tipo_campamento: 'verano' | 'primavera' | 'invierno' | 'salida_corta'
  lugar_nombre: string
  fecha_inicio: string
  fecha_fin: string
  dias_totales: number
  responsable_id?: string
  responsable_nombre?: string
  responsable_rol?: 'Dirigente' | 'Guiadora'
  asistentes_nnj: number
  asistentes_jefatura: number
  asistentes_apoderados: number
  crear_recaudacion_tesoreria?: boolean
}

interface CampamentosContextValue {
  campamentos: CampamentoPreparacion[]
  selectedCampId: string
  setSelectedCampId: (id: string) => void
  campamentoActivo: CampamentoPreparacion | null
  costoAlimentacion: number
  setCostoAlimentacion: (costo: number) => void
  resultadoPresupuesto: ReturnType<typeof calcularPresupuestoGlobal> | null
  guardadoStatus: string | null
  loadingCampamentos: boolean
  esAdmin: boolean
  esDirectivo: boolean
  esApoderado: boolean
  puedeVerTodasLasPestanas: boolean
  currentUserId?: string
  currentUserNombre?: string
  jefaturasDisponibles: JefaturaResponsable[]
  cargarJefaturasSiNecesario: () => Promise<JefaturaResponsable[]>
  handleUpdateCampamento: (cambios: Partial<CampamentoPreparacion>) => void
  handleUpdateBuses: (cotizaciones: CotizacionBusItem[], adjudicadoId?: string) => void
  handleUpdateInspeccion: (inspeccion: InspeccionBusData) => void
  handleUpdateLugares: (cotizaciones: CotizacionLugarItem[], adjudicadoId?: string) => void
  handleEliminarCampamento: (campId: string) => Promise<void>
  crearNuevoCampamento: (input: NuevoCampamentoInput) => Promise<void>
}

const CampamentosContext = createContext<CampamentosContextValue | null>(null)

export function CampamentosProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { perfil, directivo } = useDashboardContext()
  const esAdmin = !!perfil && isAdmin(perfil)
  const esDirectivo = directivo || (!!perfil && isDirectivo(perfil))
  const esApoderado = !!perfil && !esDirectivo && (isDirectivaPadres(perfil) || hasRole(perfil, Rol.Apoderado))
  const puedeVerTodasLasPestanas = esDirectivo || esApoderado
  const currentUserId = perfil?.id
  const currentUserNombre = perfil ? `${perfil.nombres || ''} ${perfil.apellidos || ''}`.trim() : undefined

  const [campamentos, setCampamentos] = useState<CampamentoPreparacion[]>([])
  const [selectedCampId, setSelectedCampId] = useState<string>('')
  const [loadingCampamentos, setLoadingCampamentos] = useState(true)
  const [guardadoStatus, setGuardadoStatus] = useState<string | null>(null)
  const [costoAlimentacion, setCostoAlimentacion] = useState<number>(0)
  const [jefaturasDisponibles, setJefaturasDisponibles] = useState<JefaturaResponsable[]>([])
  const jefaturasCargadasRef = useRef(false)

  // Cargar campamentos desde Dexie Offline
  useEffect(() => {
    let cancelado = false
    async function initCampamentos() {
      try {
        const guardados = await db.campamento_preparaciones.toArray()
        if (!cancelado) {
          if (guardados && guardados.length > 0) {
            setCampamentos(guardados)
            setSelectedCampId(guardados[0].id)
          } else {
            setCampamentos([])
            setSelectedCampId('')
          }
        }
      } catch (err) {
        console.warn('Error inicializando campamentos en Dexie:', err)
        if (!cancelado) {
          setCampamentos([])
          setSelectedCampId('')
        }
      } finally {
        if (!cancelado) setLoadingCampamentos(false)
      }
    }

    initCampamentos()
    return () => {
      cancelado = true
    }
  }, [])

  // Cargar Dirigentes y Guiadoras SOLO cuando se abre el modal de Nuevo Campamento
  const cargarJefaturasSiNecesario = useCallback(async (): Promise<JefaturaResponsable[]> => {
    if (jefaturasCargadasRef.current && jefaturasDisponibles.length > 0) {
      return jefaturasDisponibles
    }

    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('id, nombres, apellidos, rol_id, roles(name)')
        .in('rol_id', [2, 3])
        .order('nombres')

      if (!error && data && data.length > 0) {
        const list: JefaturaResponsable[] = data.map((p: any) => ({
          id: p.id,
          nombre_completo: `${p.nombres || ''} ${p.apellidos || ''}`.trim() || 'Sin nombre',
          rol_nombre: p.rol_id === 3 ? 'Guiadora' : 'Dirigente'
        }))
        setJefaturasDisponibles(list)
        jefaturasCargadasRef.current = true
        return list
      }

      const perfilesLocales = await db.perfiles.filter(p => p.rol_id === 2 || p.rol_id === 3).toArray()
      if (perfilesLocales.length > 0) {
        const list: JefaturaResponsable[] = perfilesLocales.map(p => ({
          id: p.id,
          nombre_completo: `${p.nombres || ''} ${p.apellidos || ''}`.trim() || 'Sin nombre',
          rol_nombre: p.rol_id === 3 ? 'Guiadora' : 'Dirigente'
        }))
        setJefaturasDisponibles(list)
        jefaturasCargadasRef.current = true
        return list
      }

      if (perfil && (perfil.rol_id === 2 || perfil.rol_id === 3)) {
        const miJefatura: JefaturaResponsable = {
          id: perfil.id,
          nombre_completo: `${perfil.nombres || ''} ${perfil.apellidos || ''}`.trim() || 'Mi Perfil',
          rol_nombre: perfil.rol_id === 3 ? 'Guiadora' : 'Dirigente'
        }
        const list = [miJefatura, ...FALLBACK_JEFATURAS.filter(f => f.id !== perfil.id)]
        setJefaturasDisponibles(list)
        jefaturasCargadasRef.current = true
        return list
      }

      setJefaturasDisponibles(FALLBACK_JEFATURAS)
      jefaturasCargadasRef.current = true
      return FALLBACK_JEFATURAS
    } catch (e) {
      console.warn('Error cargando dirigentes/guiadoras:', e)
      setJefaturasDisponibles(FALLBACK_JEFATURAS)
      return FALLBACK_JEFATURAS
    }
  }, [jefaturasDisponibles, perfil])

  const campamentoActivo = useMemo(() => {
    return campamentos.find(c => c.id === selectedCampId) || campamentos[0] || null
  }, [campamentos, selectedCampId])

  // Obtener costo de alimentación desde el menú guardado (importando presets/calculator bajo demanda solo si hay que recalcular)
  useEffect(() => {
    let cancelado = false
    async function cargarCostoMenu() {
      if (!campamentoActivo) {
        setCostoAlimentacion(0)
        return
      }
      try {
        let menuGuardado = campamentoActivo.menu_id
          ? await db.campamento_menus.get(campamentoActivo.menu_id)
          : undefined

        if (!menuGuardado) {
          menuGuardado = await db.campamento_menus
            .where('actividad_id')
            .equals(campamentoActivo.id)
            .first()
        }

        if (!menuGuardado) {
          menuGuardado = await db.campamento_menus.get(`menu-${campamentoActivo.id}`)
        }

        if (menuGuardado) {
          // Si ya tiene un costo calculado y guardado, usarlo inmediatamente sin cargar los presets pesados
          if (menuGuardado.costo_total_estimado && menuGuardado.costo_total_estimado > 0) {
            if (!cancelado) setCostoAlimentacion(menuGuardado.costo_total_estimado)
            return
          }

          // Solo si está en $0 y tiene bloques con contenido, importar dinámicamente el calculador para auto-reparar
          const tieneComidas = (menuGuardado.bloques || []).some(
            b =>
              (b.recetas_ids && b.recetas_ids.length > 0) ||
              (b.plato_principal_ids && b.plato_principal_ids.length > 0) ||
              (b.bebidas_ids && b.bebidas_ids.length > 0) ||
              !!b.plantilla_id
          )

          if (!tieneComidas) {
            if (!cancelado) setCostoAlimentacion(0)
            return
          }

          const [presetsMod, calcMod, recetasGuardadas, plantillasGuardadas] = await Promise.all([
            import('@/lib/campamento-menu-presets'),
            import('@/utils/campamento-menu-calculator'),
            db.campamento_recetas.toArray(),
            db.campamento_plantillas.toArray()
          ])

          const recetas = recetasGuardadas.length > 0 ? recetasGuardadas : presetsMod.DEFAULT_RECETAS
          const plantillas = plantillasGuardadas.length > 0 ? plantillasGuardadas : presetsMod.DEFAULT_PLANTILLAS
          const calculo = calcMod.calcularPresupuestoYCompras(
            menuGuardado,
            recetas,
            presetsMod.DEFAULT_INSUMOS_CATALOGO,
            plantillas
          )
          if (!cancelado) setCostoAlimentacion(calculo.costoTotal)
          if (
            menuGuardado.costo_total_estimado !== calculo.costoTotal ||
            menuGuardado.costo_por_persona !== calculo.costoPorPersona
          ) {
            await db.campamento_menus.update(menuGuardado.id, {
              costo_total_estimado: calculo.costoTotal,
              costo_por_persona: calculo.costoPorPersona
            })
          }
        } else {
          if (!cancelado) setCostoAlimentacion(0)
        }
      } catch (e) {
        console.warn('Error leyendo menú de campamento:', e)
        if (!cancelado) setCostoAlimentacion(0)
      }
    }
    cargarCostoMenu()
    return () => {
      cancelado = true
    }
  }, [campamentoActivo, pathname])

  const resultadoPresupuesto = useMemo(() => {
    if (!campamentoActivo) return null
    return calcularPresupuestoGlobal(campamentoActivo, costoAlimentacion)
  }, [campamentoActivo, costoAlimentacion])

  const persistirCampamento = useCallback(async (actualizado: CampamentoPreparacion) => {
    try {
      const listo = {
        ...actualizado,
        updated_at: new Date().toISOString()
      }
      setCampamentos(prev => prev.map(c => (c.id === listo.id ? listo : c)))
      await db.campamento_preparaciones.put(listo)
      setGuardadoStatus('Guardado offline ✓')
      setTimeout(() => setGuardadoStatus(null), 2500)
    } catch (err) {
      console.error('Error guardando campamento en Dexie:', err)
    }
  }, [])

  const handleUpdateCampamento = useCallback((cambios: Partial<CampamentoPreparacion>) => {
    if (!campamentoActivo) return
    persistirCampamento({ ...campamentoActivo, ...cambios })
  }, [campamentoActivo, persistirCampamento])

  const handleUpdateBuses = useCallback((cotizaciones: CotizacionBusItem[], adjudicadoId?: string) => {
    if (!campamentoActivo) return
    persistirCampamento({
      ...campamentoActivo,
      cotizaciones_bus: cotizaciones,
      bus_adjudicado_id: adjudicadoId
    })
  }, [campamentoActivo, persistirCampamento])

  const handleUpdateInspeccion = useCallback((inspeccion: InspeccionBusData) => {
    if (!campamentoActivo) return
    persistirCampamento({
      ...campamentoActivo,
      inspeccion_bus: inspeccion
    })
  }, [campamentoActivo, persistirCampamento])

  const handleUpdateLugares = useCallback((cotizaciones: CotizacionLugarItem[], adjudicadoId?: string) => {
    if (!campamentoActivo) return
    persistirCampamento({
      ...campamentoActivo,
      cotizaciones_lugar: cotizaciones,
      lugar_adjudicado_id: adjudicadoId
    })
  }, [campamentoActivo, persistirCampamento])

  const crearNuevoCampamento = useCallback(async (input: NuevoCampamentoInput) => {
    const nuevoCampId = `camp-${Date.now()}`
    const nuevoMenuId = `menu-${nuevoCampId}`

    const nuevo: CampamentoPreparacion = {
      id: nuevoCampId,
      nombre: input.nombre.trim(),
      tipo_campamento: input.tipo_campamento,
      lugar_nombre: input.lugar_nombre.trim() || 'Por definir',
      fecha_inicio: input.fecha_inicio,
      fecha_fin: input.fecha_fin,
      dias_totales: input.dias_totales,
      responsable_id: input.responsable_id || undefined,
      responsable_nombre: input.responsable_nombre || 'Sin asignar',
      responsable_rol: input.responsable_rol,
      asistentes_nnj: Number(input.asistentes_nnj) || 0,
      asistentes_jefatura: Number(input.asistentes_jefatura) || 0,
      asistentes_apoderados: Number(input.asistentes_apoderados) || 0,
      eximir_jefatura: true,
      eximir_apoderados: true,
      margen_imprevistos_pct: 5,
      menu_id: nuevoMenuId,
      cotizaciones_bus: [],
      cotizaciones_lugar: [],
      otros_costos: [],
      programa: {
        momentos_grupales: [],
        actividades_unidades: []
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    // Crear recaudación asociada en Tesorería si está habilitado
    if (input.crear_recaudacion_tesoreria !== false && currentUserId) {
      try {
        const hoy = new Date().toISOString().split('T')[0]
        const nombreRec = `Campamento: ${nuevo.nombre}`
        const payload: Record<string, any> = {
          nombre: nombreRec,
          fecha_inicio: hoy,
          plazo_maximo: nuevo.fecha_inicio || hoy,
          unidad: 'Grupal',
          creado_por: currentUserId,
          estado: 'abierta'
        }
        const grupoId = (perfil as any)?.grupo_id
        if (grupoId) {
          payload.grupo_id = grupoId
        }
        const { data: recCreada, error: recErr } = await supabase
          .from('tesoreria_recaudaciones')
          .insert(payload)
          .select('id, nombre')
          .single()

        if (!recErr && recCreada?.id) {
          nuevo.recaudacion_id = recCreada.id
          nuevo.recaudacion_nombre = recCreada.nombre || nombreRec
        }
      } catch (err) {
        console.warn('No se pudo crear la recaudación asociada en Tesorería (se puede vincular luego):', err)
      }
    }

    // Importar dinámicamente generarMenuEnBlanco solo al crear un nuevo campamento
    const { generarMenuEnBlanco } = await import('@/lib/campamento-menu-presets')
    const totalComensales = nuevo.asistentes_nnj + nuevo.asistentes_jefatura + nuevo.asistentes_apoderados
    const menuLimpio = generarMenuEnBlanco(nuevoMenuId, nuevo.dias_totales, totalComensales)
    menuLimpio.actividad_id = nuevoCampId
    menuLimpio.actividad_nombre = nuevo.nombre

    await db.campamento_menus.put(menuLimpio)
    await db.campamento_preparaciones.put(nuevo)

    setCampamentos(prev => [nuevo, ...prev])
    setSelectedCampId(nuevo.id)
    setCostoAlimentacion(0)
    setGuardadoStatus(
      nuevo.recaudacion_id
        ? '¡Campamento y recaudación en Tesorería creados! ✓'
        : '¡Nuevo campamento en blanco creado! ✓'
    )
    setTimeout(() => setGuardadoStatus(null), 3000)
  }, [currentUserId, perfil])

  const handleEliminarCampamento = useCallback(async (campId: string) => {
    if (!esAdmin) {
      alert('Solo los usuarios con rol Administrador tienen permisos para eliminar campamentos.')
      return
    }

    const campAEliminar = campamentos.find(c => c.id === campId)
    if (!campAEliminar) return

    const confirmacion = window.confirm(
      `¿Estás seguro de eliminar permanentemente el campamento "${campAEliminar.nombre}"?\n\nEsta acción borrará también su menú asociado, presupuestos, cotizaciones y programa.`
    )
    if (!confirmacion) return

    try {
      await db.campamento_preparaciones.delete(campId)
      if (campAEliminar.menu_id) {
        await db.campamento_menus.delete(campAEliminar.menu_id)
      }
      await db.campamento_menus.delete(`menu-${campId}`)

      const filtrados = campamentos.filter(c => c.id !== campId)
      setCampamentos(filtrados)
      setSelectedCampId(filtrados.length > 0 ? filtrados[0].id : '')
      setGuardadoStatus('Campamento eliminado ✓')
      setTimeout(() => setGuardadoStatus(null), 3000)
    } catch (err) {
      console.error('Error al eliminar campamento:', err)
      alert('Hubo un error al eliminar el campamento.')
    }
  }, [campamentos, esAdmin])

  const value = useMemo<CampamentosContextValue>(() => ({
    campamentos,
    selectedCampId,
    setSelectedCampId,
    campamentoActivo,
    costoAlimentacion,
    setCostoAlimentacion,
    resultadoPresupuesto,
    guardadoStatus,
    loadingCampamentos,
    esAdmin,
    esDirectivo,
    esApoderado,
    puedeVerTodasLasPestanas,
    currentUserId,
    currentUserNombre,
    jefaturasDisponibles,
    cargarJefaturasSiNecesario,
    handleUpdateCampamento,
    handleUpdateBuses,
    handleUpdateInspeccion,
    handleUpdateLugares,
    handleEliminarCampamento,
    crearNuevoCampamento
  }), [
    campamentos,
    selectedCampId,
    campamentoActivo,
    costoAlimentacion,
    resultadoPresupuesto,
    guardadoStatus,
    loadingCampamentos,
    esAdmin,
    esDirectivo,
    esApoderado,
    puedeVerTodasLasPestanas,
    currentUserId,
    currentUserNombre,
    jefaturasDisponibles,
    cargarJefaturasSiNecesario,
    handleUpdateCampamento,
    handleUpdateBuses,
    handleUpdateInspeccion,
    handleUpdateLugares,
    handleEliminarCampamento,
    crearNuevoCampamento
  ])

  return (
    <CampamentosContext.Provider value={value}>
      {children}
    </CampamentosContext.Provider>
  )
}

export function useCampamentosContext() {
  const ctx = useContext(CampamentosContext)
  if (!ctx) {
    throw new Error('useCampamentosContext debe usarse dentro de CampamentosProvider')
  }
  return ctx
}
