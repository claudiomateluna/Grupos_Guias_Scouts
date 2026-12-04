'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import type {
  CampamentoPreparacion,
  OtroCostoCampamentoItem,
  ParticipanteCampamentoNNJ
} from '@/types/campamento-preparacion'
import type { CalculoPresupuestoGlobalResultado } from '@/utils/campamento-presupuesto-global'
import { useDashboardContext } from '@/contexts/DashboardContext'
import { supabase } from '@/lib/supabase'
import { db } from '@/lib/db'
import { Rol, hasRole, isDirectivaPadres, isNNJ } from '@/lib/roles'

const ROLES_NNJ = [Rol.NNJ1, Rol.NNJ2, Rol.NNJ3, Rol.NNJ4, Rol.NNJ5, Rol.NNJ6]

interface Props {
  campamento: CampamentoPreparacion
  resultado: CalculoPresupuestoGlobalResultado
  onUpdateCampamento: (cambios: Partial<CampamentoPreparacion>) => void
  readOnly?: boolean
}

export const CampamentoPresupuestoGlobalTab: React.FC<Props> = ({
  campamento,
  resultado,
  onUpdateCampamento,
  readOnly = false
}) => {
  const { perfil } = useDashboardContext()
  const esUsuarioNNJ = !!perfil && isNNJ(perfil)
  const esUsuarioApoderado = !!perfil && readOnly && (isDirectivaPadres(perfil) || hasRole(perfil, Rol.Apoderado))

  const [nuevoGasto, setNuevoGasto] = useState<Partial<OtroCostoCampamentoItem>>({
    descripcion: '',
    categoria: 'materiales',
    monto_clp: 50000
  })

  // Lista de NNJ cargados desde perfiles (para directivos: todo el grupo; para apoderados: solo sus pupilos; para NNJ: solo sí mismo)
  const [nnjPerfiles, setNnjPerfiles] = useState<Array<{ id: string; nombre_completo: string; unidad_nombre?: string }>>([])
  const [cargandoNnj, setCargandoNnj] = useState(false)
  const [busquedaNnj, setBusquedaNnj] = useState('')
  const [filtroUnidadNnj, setFiltroUnidadNnj] = useState('todas')

  // Integración con Tesorería -> Recaudaciones
  const [pagosPorUsuario, setPagosPorUsuario] = useState<Record<string, number>>({})
  const [totalRecaudadoTesoreria, setTotalRecaudadoTesoreria] = useState<number>(0)
  const [recaudacionesDisponibles, setRecaudacionesDisponibles] = useState<Array<{ id: string; nombre: string; estado: string }>>([])
  const [vinculandoRecaudacion, setVinculandoRecaudacion] = useState(false)

  // Cargar datos de la recaudación vinculada (comprobantes validados) o lista de recaudaciones abiertas para vincular
  useEffect(() => {
    let cancelado = false
    async function cargarTesoreria() {
      try {
        if (campamento.recaudacion_id) {
          const { data: comps, error: cErr } = await supabase
            .from('tesoreria_recaudaciones_comprobantes')
            .select('id, monto, estado')
            .eq('recaudacion_id', campamento.recaudacion_id)
            .eq('estado', 'validado')

          if (!cErr && comps && comps.length > 0) {
            const compIds = comps.map(c => c.id)
            const { data: cUsers } = await supabase
              .from('tesoreria_recaudaciones_comprobantes_usuarios')
              .select('comprobante_id, usuario_id')
              .in('comprobante_id', compIds)

            const usuariosPorComp = new Map<string, string[]>()
            ;(cUsers || []).forEach((cu: any) => {
              const lista = usuariosPorComp.get(cu.comprobante_id) || []
              lista.push(cu.usuario_id)
              usuariosPorComp.set(cu.comprobante_id, lista)
            })

            const mapaPagos: Record<string, number> = {}
            let totalVal = 0
            comps.forEach((c: any) => {
              const monto = Number(c.monto) || 0
              totalVal += monto
              const usuarios = usuariosPorComp.get(c.id) || []
              if (usuarios.length > 0) {
                const porUsuario = Math.round(monto / usuarios.length)
                usuarios.forEach(uid => {
                  mapaPagos[uid] = (mapaPagos[uid] || 0) + porUsuario
                })
              }
            })

            if (!cancelado) {
              setPagosPorUsuario(mapaPagos)
              setTotalRecaudadoTesoreria(totalVal)
            }
          } else if (!cancelado) {
            setPagosPorUsuario({})
            setTotalRecaudadoTesoreria(0)
          }
        } else if (!readOnly) {
          const { data: recs } = await supabase
            .from('tesoreria_recaudaciones')
            .select('id, nombre, estado')
            .eq('estado', 'abierta')
            .order('created_at', { ascending: false })
          if (!cancelado) {
            setRecaudacionesDisponibles((recs || []) as Array<{ id: string; nombre: string; estado: string }>)
            setPagosPorUsuario({})
            setTotalRecaudadoTesoreria(0)
          }
        }
      } catch (err) {
        console.warn('Error sincronizando recaudación de Tesorería:', err)
      }
    }

    cargarTesoreria()
    return () => {
      cancelado = true
    }
  }, [campamento.recaudacion_id, readOnly])

  const crearYVincularRecaudacion = async () => {
    if (readOnly || !perfil) return
    setVinculandoRecaudacion(true)
    try {
      const hoy = new Date().toISOString().split('T')[0]
      const nombreRec = `Campamento: ${campamento.nombre}`
      const payload: Record<string, any> = {
        nombre: nombreRec,
        fecha_inicio: hoy,
        plazo_maximo: campamento.fecha_inicio || hoy,
        unidad: 'Grupal',
        creado_por: perfil.id,
        estado: 'abierta'
      }
      const grupoId = (perfil as any)?.grupo_id
      if (grupoId) payload.grupo_id = grupoId

      const { data, error } = await supabase
        .from('tesoreria_recaudaciones')
        .insert(payload)
        .select('id, nombre')
        .single()

      if (error) throw error
      if (data?.id) {
        onUpdateCampamento({
          recaudacion_id: data.id,
          recaudacion_nombre: data.nombre || nombreRec
        })

        // Sincronizar descuentos individuales ya existentes hacia la nueva recaudación
        const descuentosExistentes = (campamento.participantes_nnj || []).filter(
          p => (p.descuento_individual_clp || 0) > 0
        )
        if (descuentosExistentes.length > 0) {
          await supabase.from('tesoreria_recaudaciones_descuentos').upsert(
            descuentosExistentes.map(p => ({
              recaudacion_id: data.id,
              usuario_id: p.perfil_id,
              descuento: p.descuento_individual_clp,
              motivo: 'Aporte campañas económicas (Campamento)',
              registrado_por: perfil.id
            })),
            { onConflict: 'recaudacion_id,usuario_id' }
          )
        }
      }
    } catch (err) {
      console.error('Error creando recaudación en Tesorería:', err)
      alert('No se pudo crear la recaudación en Tesorería. Verifica tu conexión o permisos.')
    } finally {
      setVinculandoRecaudacion(false)
    }
  }

  const sincronizarDescuentoEnTesoreria = async (usuarioId: string, descuento: number) => {
    if (readOnly || !campamento.recaudacion_id || !perfil) return
    try {
      if (descuento <= 0) {
        await supabase
          .from('tesoreria_recaudaciones_descuentos')
          .delete()
          .eq('recaudacion_id', campamento.recaudacion_id)
          .eq('usuario_id', usuarioId)
      } else {
        await supabase.from('tesoreria_recaudaciones_descuentos').upsert(
          {
            recaudacion_id: campamento.recaudacion_id,
            usuario_id: usuarioId,
            descuento,
            motivo: 'Aporte campañas económicas (Campamento)',
            registrado_por: perfil.id
          },
          { onConflict: 'recaudacion_id,usuario_id' }
        )
      }
    } catch (err) {
      console.warn('Error sincronizando descuento individual en Tesorería:', err)
    }
  }

  useEffect(() => {
    let cancelado = false

    async function cargarNnjPermitidos() {
      if (!perfil) {
        setNnjPerfiles([])
        return
      }
      setCargandoNnj(true)
      try {
        // Caso 1: Directivo / Admin -> todos los NNJ activos del grupo
        if (!readOnly) {
          let query = supabase
            .from('perfiles')
            .select('id, nombres, apellidos, rol_id, unidades(nombre)')
            .in('rol_id', ROLES_NNJ)
            .order('nombres')

          const grupoId = (perfil as any)?.grupo_id
          if (grupoId) {
            query = query.eq('grupo_id', grupoId)
          }

          const { data, error } = await query
          if (!error && data && data.length > 0) {
            if (!cancelado) {
              setNnjPerfiles(
                data.map((p: any) => ({
                  id: p.id,
                  nombre_completo: `${p.nombres || ''} ${p.apellidos || ''}`.trim() || 'Sin nombre',
                  unidad_nombre: p.unidades?.nombre || undefined
                }))
              )
            }
            return
          }

          // Fallback offline en Dexie
          const locales = await db.perfiles.filter(p => ROLES_NNJ.includes(p.rol_id as Rol)).toArray()
          if (!cancelado) {
            setNnjPerfiles(
              locales.map(p => ({
                id: p.id,
                nombre_completo: `${p.nombres || ''} ${p.apellidos || ''}`.trim() || 'Sin nombre',
                unidad_nombre: p.unidades?.nombre || undefined
              }))
            )
          }
          return
        }

        // Caso 2: NNJ -> SOLO sí mismo
        if (esUsuarioNNJ) {
          if (!cancelado) {
            setNnjPerfiles([
              {
                id: perfil.id,
                nombre_completo: `${perfil.nombres || ''} ${perfil.apellidos || ''}`.trim() || 'Mi Perfil',
                unidad_nombre: perfil.unidades?.nombre || undefined
              }
            ])
          }
          return
        }

        // Caso 3: Apoderado -> SOLO sus pupilos vinculados (apoderado_id === perfil.id)
        if (esUsuarioApoderado) {
          const { data, error } = await supabase
            .from('perfiles')
            .select('id, nombres, apellidos, rol_id, unidades(nombre)')
            .eq('apoderado_id', perfil.id)
            .order('nombres')

          if (!error && data) {
            if (!cancelado) {
              setNnjPerfiles(
                data.map((p: any) => ({
                  id: p.id,
                  nombre_completo: `${p.nombres || ''} ${p.apellidos || ''}`.trim() || 'Sin nombre',
                  unidad_nombre: p.unidades?.nombre || undefined
                }))
              )
            }
          } else if (!cancelado) {
            setNnjPerfiles([])
          }
          return
        }

        if (!cancelado) setNnjPerfiles([])
      } catch (err) {
        console.warn('Error cargando lista de NNJ para presupuesto:', err)
        if (!cancelado) setNnjPerfiles([])
      } finally {
        if (!cancelado) setCargandoNnj(false)
      }
    }

    cargarNnjPermitidos()
    return () => {
      cancelado = true
    }
  }, [perfil, readOnly, esUsuarioNNJ, esUsuarioApoderado])

  // Combinar perfiles permitidos con el estado guardado en `campamento.participantes_nnj`
  const listaNnjCombinada = useMemo<ParticipanteCampamentoNNJ[]>(() => {
    const guardadosMap = new Map<string, ParticipanteCampamentoNNJ>()
    ;(campamento.participantes_nnj || []).forEach(p => {
      guardadosMap.set(p.perfil_id, p)
    })

    const resultadoLista: ParticipanteCampamentoNNJ[] = nnjPerfiles.map(p => {
      const guardado = guardadosMap.get(p.id)
      return {
        perfil_id: p.id,
        nombre_completo: p.nombre_completo,
        unidad_nombre: p.unidad_nombre || guardado?.unidad_nombre,
        asiste: guardado?.asiste ?? false,
        descuento_individual_clp: guardado?.descuento_individual_clp ?? 0
      }
    })

    // Solo para directivos: incluir también registros guardados que ya no estén en el listado cargado
    if (!readOnly) {
      const idsCargados = new Set(nnjPerfiles.map(p => p.id))
      ;(campamento.participantes_nnj || []).forEach(g => {
        if (!idsCargados.has(g.perfil_id)) {
          resultadoLista.push(g)
        }
      })
    }

    return resultadoLista.sort((a, b) => a.nombre_completo.localeCompare(b.nombre_completo, 'es'))
  }, [nnjPerfiles, campamento.participantes_nnj, readOnly])

  const unidadesDisponiblesNnj = useMemo(() => {
    const set = new Set<string>()
    listaNnjCombinada.forEach(p => {
      if (p.unidad_nombre) set.add(p.unidad_nombre)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))
  }, [listaNnjCombinada])

  const listaNnjFiltrada = useMemo(() => {
    const q = busquedaNnj.trim().toLowerCase()
    return listaNnjCombinada.filter(p => {
      if (filtroUnidadNnj !== 'todas' && (p.unidad_nombre || '') !== filtroUnidadNnj) return false
      if (!q) return true
      return (
        p.nombre_completo.toLowerCase().includes(q) ||
        (p.unidad_nombre || '').toLowerCase().includes(q)
      )
    })
  }, [listaNnjCombinada, busquedaNnj, filtroUnidadNnj])

  const totalNnjMarcados = useMemo(
    () => listaNnjCombinada.filter(p => p.asiste).length,
    [listaNnjCombinada]
  )

  const actualizarParticipanteNnj = (
    participante: ParticipanteCampamentoNNJ,
    cambios: Partial<Pick<ParticipanteCampamentoNNJ, 'asiste' | 'descuento_individual_clp'>>
  ) => {
    if (readOnly) return
    const actuales = campamento.participantes_nnj || []
    const idx = actuales.findIndex(p => p.perfil_id === participante.perfil_id)
    const actualizado: ParticipanteCampamentoNNJ = {
      ...participante,
      ...cambios
    }

    let nuevos: ParticipanteCampamentoNNJ[]
    if (idx >= 0) {
      nuevos = [...actuales]
      nuevos[idx] = actualizado
    } else {
      nuevos = [...actuales, actualizado]
    }

    onUpdateCampamento({ participantes_nnj: nuevos })
  }

  const agregarOtroGasto = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nuevoGasto.descripcion?.trim() || !nuevoGasto.monto_clp) return

    const item: OtroCostoCampamentoItem = {
      id: `otr-${Date.now()}`,
      descripcion: nuevoGasto.descripcion.trim(),
      categoria: (nuevoGasto.categoria as any) || 'materiales',
      monto_clp: nuevoGasto.monto_clp
    }

    const nuevosOtros = [...(campamento.otros_costos || []), item]
    onUpdateCampamento({ otros_costos: nuevosOtros })
    setNuevoGasto({ descripcion: '', categoria: 'materiales', monto_clp: 50000 })
  }

  const eliminarOtroGasto = (id: string) => {
    const nuevosOtros = (campamento.otros_costos || []).filter(o => o.id !== id)
    onUpdateCampamento({ otros_costos: nuevosOtros })
  }

  return (
    <div className="space-y-2 text-[1em]">
      {/* KPIs Destacados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-pclr1 dark:bg-pdclr1 text-center border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-1">
          <span className="text-[0.8em] uppercase font-semibold text-pclr7 dark:text-pdclr7 tracking-wider">
            Presupuesto Gran Total
          </span>
          <p className="text-[1.8em] font-black text-[#001558] tracking-tight">
            ${resultado.granTotal.toLocaleString('es-CL')}
          </p>
          {resultado.aporteCampanasEconomicas > 0 ? (
            <span className="text-[0.8em] text-emerald-600 dark:text-emerald-400 font-semibold block">
              Campañas: -${resultado.aporteCampanasEconomicas.toLocaleString('es-CL')} (Bruto: ${resultado.granTotalBruto.toLocaleString('es-CL')})
            </span>
          ) : (
            <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block">
              Alimentación + Bus + Terreno + Gastos
            </span>
          )}
        </div>

        <div className="bg-pclr1 dark:bg-pdclr1 text-center border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-1">
          <span className="text-[0.8em] uppercase font-semibold text-pclr7 dark:text-pdclr7 tracking-wider">
            Cuota por Participante
          </span>
          <p className="text-[1.8em] font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
            ${resultado.cuotaPorPersona.toLocaleString('es-CL')}
          </p>
          <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block">
            Base: {resultado.totalPagantes} pagantes de {resultado.totalAsistentes} totales
          </span>
        </div>

        <div className="bg-pclr1 dark:bg-pdclr1 text-center border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-1">
          <span className="text-[0.8em] uppercase font-semibold text-pclr7 dark:text-pdclr7 tracking-wider">
            Cuota si Todos Pagaran
          </span>
          <p className="text-[1.8em] font-black text-pclr4 dark:text-pdclr4 tracking-tight">
            ${resultado.cuotaSiTodosPagaran.toLocaleString('es-CL')}
          </p>
          <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block">
            Sin exenciones ({resultado.totalAsistentes} personas)
          </span>
        </div>

        <div className="bg-pclr1 dark:bg-pdclr1 text-center border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-1">
          <span className="text-[0.8em] uppercase font-semibold text-pclr7 dark:text-pdclr7 tracking-wider">
            Aporte Solidario
          </span>
          <p className="text-[1.8em] font-black text-purple-600 dark:text-purple-400 tracking-tight">
            +${resultado.subsidioVoluntariosPorPersona.toLocaleString('es-CL')}
          </p>
          <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block">
            Por beneficiario para cubrir dirigentes, Guiadoras y apoderados
          </span>
        </div>
      </div>

      {/* Panel de Configuración de Cuotas y Voluntariado */}
      <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-2">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-pclr13 dark:border-pdclr13 pb-2">
          <div>
            <h3 className="text-[1.25em] font-semibold text-pclr4 dark:text-pdclr4 flex items-center gap-2">
              <span>👥</span> Asistentes y Exención para Voluntarios
            </h3>
            <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
              {readOnly 
                ? 'Detalle de participantes proyectados y políticas de exención aplicadas al campamento.' 
                : 'Configura la cantidad de asistentes por estamento y define si dirigentes, guiadoras y apoderados pagan o son exentos.'}
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 border border-pclr13 dark:border-pdclr13 hover:bg-pclr3 dark:hover:bg-pdclr3 font-medium rounded-xl text-[0.9em] flex items-center gap-2 transition"
          >
            <span>🖨️</span> Imprimir Balance
          </button>
        </div>

        {/* Responsable de Campamento */}
        {campamento.responsable_nombre && (
          <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">👤</span>
              <div>
                <span className="text-[0.8em] uppercase font-bold text-amber-800 dark:text-amber-400 block">
                  Responsable a Cargo del Campamento
                </span>
                <span className="font-bold text-pclr4 dark:text-pdclr4 text-[1.05em]">
                  {campamento.responsable_nombre}
                  {campamento.responsable_rol && (
                    <span className="ml-2 text-[0.8em] px-2 py-0.5 rounded-full font-semibold bg-pclr3 dark:bg-pdclr3 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                      Rol: {campamento.responsable_rol}
                    </span>
                  )}
                </span>
              </div>
            </div>
            <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 italic hidden sm:inline">
              Supervisa tiempos, seguridad y ejecución general
            </span>
          </div>
        )}

        {/* Conteo de asistentes y ajustes financieros (Grilla balanceada 3 + 2) */}
        {readOnly ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-pclr2 dark:bg-pdclr2 p-3.5 rounded-xl border border-pclr13 dark:border-pdclr13">
                <span className="block text-[0.85em] font-semibold text-pclr7 dark:text-pdclr7 mb-1">
                  Lobatos / Scouts / Guías (NNJ)
                </span>
                <p className="text-[1.4em] font-black text-pclr4 dark:text-pdclr4">
                  {campamento.asistentes_nnj} <span className="text-[0.55em] font-normal text-pclr7 dark:text-pdclr7">participantes</span>
                </p>
              </div>

              <div className="bg-pclr2 dark:bg-pdclr2 p-3.5 rounded-xl border border-pclr13 dark:border-pdclr13">
                <span className="block text-[0.85em] font-semibold text-pclr7 dark:text-pdclr7 mb-1">
                  Guiadoras y Dirigentes
                </span>
                <p className="text-[1.4em] font-black text-pclr4 dark:text-pdclr4">
                  {campamento.asistentes_jefatura} <span className="text-[0.55em] font-normal text-pclr7 dark:text-pdclr7">dirigentes/guiadoras</span>
                </p>
              </div>

              <div className="bg-pclr2 dark:bg-pdclr2 p-3.5 rounded-xl border border-pclr13 dark:border-pdclr13">
                <span className="block text-[0.85em] font-semibold text-pclr7 dark:text-pdclr7 mb-1">
                  Apoderados de Apoyo / Cocina
                </span>
                <p className="text-[1.4em] font-black text-pclr4 dark:text-pdclr4">
                  {campamento.asistentes_apoderados} <span className="text-[0.55em] font-normal text-pclr7 dark:text-pdclr7">apoyo</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-pclr2 dark:bg-pdclr2 p-3.5 rounded-xl border border-pclr13 dark:border-pdclr13">
                <span className="block text-[0.85em] font-semibold text-pclr7 dark:text-pdclr7 mb-1">
                  Margen de Imprevistos
                </span>
                <p className="text-[1.4em] font-black text-pclr4 dark:text-pdclr4">
                  {campamento.margen_imprevistos_pct}% <span className="text-[0.55em] font-normal text-pclr7 dark:text-pdclr7">contingencia</span>
                </p>
              </div>

              <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                <span className="block text-[0.85em] font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                  💰 Aporte general por campañas económicas
                </span>
                <p className="text-[1.4em] font-black text-emerald-700 dark:text-emerald-400">
                  -${(campamento.aporte_campanas_economicas_clp || 0).toLocaleString('es-CL')}{' '}
                  <span className="text-[0.55em] font-normal text-pclr7 dark:text-pdclr7">descontado del total</span>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[0.9em] font-semibold text-pclr4 dark:text-pdclr4 mb-1">
                  Lobatos / Scouts / Guías (NNJ)
                </label>
                <input
                  type="number"
                  min={1}
                  value={campamento.asistentes_nnj}
                  onChange={e => onUpdateCampamento({ asistentes_nnj: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[1.15em] font-bold"
                />
              </div>

              <div>
                <label className="block text-[0.9em] font-semibold text-pclr4 dark:text-pdclr4 mb-1">
                  Guiadoras y Dirigentes
                </label>
                <input
                  type="number"
                  min={0}
                  value={campamento.asistentes_jefatura}
                  onChange={e => onUpdateCampamento({ asistentes_jefatura: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[1.15em] font-bold"
                />
              </div>

              <div>
                <label className="block text-[0.9em] font-semibold text-pclr4 dark:text-pdclr4 mb-1">
                  Apoderados de Apoyo / Cocina
                </label>
                <input
                  type="number"
                  min={0}
                  value={campamento.asistentes_apoderados}
                  onChange={e => onUpdateCampamento({ asistentes_apoderados: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[1.15em] font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[0.9em] font-semibold text-pclr4 dark:text-pdclr4 mb-1">
                  Margen de Imprevistos (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={campamento.margen_imprevistos_pct}
                  onChange={e => onUpdateCampamento({ margen_imprevistos_pct: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[1.15em] font-bold"
                />
              </div>

              <div>
                <label className="block text-[0.9em] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                  💰 Aporte general por campañas económicas ($ CLP)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700 dark:text-emerald-400 font-bold">-$</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={campamento.aporte_campanas_economicas_clp || 0}
                    onChange={e =>
                      onUpdateCampamento({
                        aporte_campanas_economicas_clp: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full pl-9 pr-3 py-2 border border-emerald-300 dark:border-emerald-800 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[1.15em] font-bold text-emerald-700 dark:text-emerald-400"
                  />
                </div>
                <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 mt-1">
                  Fondos reunidos durante el año que se descuentan del costo total del campamento.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Toggles o estado de exención */}
        {readOnly ? (
          <div className="bg-pclr2 dark:bg-pdclr2 p-4 rounded-xl flex flex-col sm:flex-row gap-6">
            <div className="flex items-start gap-3">
              <span className="text-xl">{campamento.eximir_jefatura ? '✅' : 'ℹ️'}</span>
              <div>
                <span className="font-semibold text-pclr4 dark:text-pdclr4 block">
                  Dirigentes y Guiadoras: {campamento.eximir_jefatura ? 'Exentos de pago' : 'Pagan cuota'}
                </span>
                <span className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                  {campamento.eximir_jefatura
                    ? 'La cuota de dirigentes y guiadoras voluntarios se prorratea solidariamente entre los beneficiarios.'
                    : 'Cada dirigente abona su cuota individual de campamento.'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-xl">{campamento.eximir_apoderados ? '✅' : 'ℹ️'}</span>
              <div>
                <span className="font-semibold text-pclr4 dark:text-pdclr4 block">
                  Apoderados de Apoyo (Cocina): {campamento.eximir_apoderados ? 'Exentos de pago' : 'Pagan cuota'}
                </span>
                <span className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                  {campamento.eximir_apoderados
                    ? 'Los apoderados que apoyan en intendencia y cocina asisten con costo $0.'
                    : 'Los apoderados de apoyo financian su cuota de campamento.'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-pclr2 dark:bg-pdclr2 p-4 rounded-xl flex flex-col sm:flex-row gap-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={campamento.eximir_jefatura}
                onChange={e => onUpdateCampamento({ eximir_jefatura: e.target.checked })}
                className="w-5 h-5 rounded border-pclr13 dark:border-pdclr13 text-[#001558] focus:ring-[#001558]"
              />
              <div>
                <span className="font-semibold text-pclr4 dark:text-pdclr4 block">
                  Eximir a Dirigentes y Guiadoras del pago
                </span>
                <span className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                  La cuota de dirigentes y guiadoras voluntarios se prorratea solidariamente entre los beneficiarios.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={campamento.eximir_apoderados}
                onChange={e => onUpdateCampamento({ eximir_apoderados: e.target.checked })}
                className="w-5 h-5 rounded border-pclr13 dark:border-pdclr13 text-[#001558] focus:ring-[#001558]"
              />
              <div>
                <span className="font-semibold text-pclr4 dark:text-pdclr4 block">
                  Eximir a Apoderados de Apoyo (Cocina)
                </span>
                <span className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                  Los apoderados que apoyan en intendencia y cocina asisten con costo $0.
                </span>
              </div>
            </label>
          </div>
        )}
      </div>

      {/* Desglose de Gastos y Porcentajes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-4">
          <h4 className="font-bold text-[1.2em] text-pclr4 dark:text-pdclr4 flex items-center gap-2">
            <span>📊</span> Distribución del Presupuesto
          </h4>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[0.9em] mb-1">
                <span className="font-medium text-pclr4 dark:text-pdclr4">
                  🥪 Alimentación y Menú
                </span>
                <span className="font-bold text-pclr4 dark:text-pdclr4">
                  ${resultado.costoAlimentacion.toLocaleString('es-CL')} ({resultado.porcentajeAlimentacion}%)
                </span>
              </div>
              <div className="w-full h-2 bg-pclr3 dark:bg-pdclr3 rounded-full overflow-hidden">
                <div className="h-full bg-orange-500" style={{ width: `${resultado.porcentajeAlimentacion}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[0.9em] mb-1">
                <span className="font-medium text-pclr4 dark:text-pdclr4">
                  🚌 Transporte / Buses
                  {resultado.busAdjudicado && (
                    <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 font-normal ml-1">
                      ({resultado.busAdjudicado.empresa_nombre})
                    </span>
                  )}
                </span>
                <span className="font-bold text-pclr4 dark:text-pdclr4">
                  ${resultado.costoTransporte.toLocaleString('es-CL')} ({resultado.porcentajeTransporte}%)
                </span>
              </div>
              <div className="w-full h-2 bg-pclr3 dark:bg-pdclr3 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600" style={{ width: `${resultado.porcentajeTransporte}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[0.9em] mb-1">
                <span className="font-medium text-pclr4 dark:text-pdclr4">
                  🏕️ Terreno y Estadía
                  {resultado.lugarAdjudicado && (
                    <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 font-normal ml-1">
                      ({resultado.lugarAdjudicado.nombre_lugar})
                    </span>
                  )}
                </span>
                <span className="font-bold text-pclr4 dark:text-pdclr4">
                  ${resultado.costoEstadia.toLocaleString('es-CL')} ({resultado.porcentajeEstadia}%)
                </span>
              </div>
              <div className="w-full h-2 bg-pclr3 dark:bg-pdclr3 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600" style={{ width: `${resultado.porcentajeEstadia}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[0.9em] mb-1">
                <span className="font-medium text-pclr4 dark:text-pdclr4">
                  🛠️ Otros Gastos e Imprevistos ({campamento.margen_imprevistos_pct}%)
                </span>
                <span className="font-bold text-pclr4 dark:text-pdclr4">
                  ${(resultado.costoOtros + resultado.montoImprevistos).toLocaleString('es-CL')} ({resultado.porcentajeOtros}%)
                </span>
              </div>
              <div className="w-full h-2 bg-pclr3 dark:bg-pdclr3 rounded-full overflow-hidden">
                <div className="h-full bg-purple-600" style={{ width: `${resultado.porcentajeOtros}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Otros Gastos Misceláneos */}
        <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="space-y-3">
            <h4 className="font-bold text-[1.2em] text-pclr4 dark:text-pdclr4 flex items-center gap-2">
              <span>🛠️</span> Otros Gastos y Materiales de Campamento
            </h4>

            {campamento.otros_costos && campamento.otros_costos.length > 0 ? (
              <div className="divide-y divide-pclr13 dark:divide-pdclr13 max-h-48 overflow-y-auto">
                {campamento.otros_costos.map(o => (
                  <div key={o.id} className="py-2 flex items-center justify-between text-[0.9em]">
                    <div>
                      <span className="font-semibold text-pclr4 dark:text-pdclr4">{o.descripcion}</span>
                      <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block uppercase">{o.categoria}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-pclr4 dark:text-pdclr4">
                        ${o.monto_clp.toLocaleString('es-CL')}
                      </span>
                      {!readOnly && (
                        <button
                          onClick={() => eliminarOtroGasto(o.id)}
                          className="text-red-500 hover:text-red-700 text-[0.9em]"
                          title="Eliminar gasto"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 italic">No hay otros gastos registrados aún.</p>
            )}
          </div>

          {/* Formulario rápido para agregar otro gasto (solo directivos) */}
          {!readOnly && (
            <form onSubmit={agregarOtroGasto} className="pt-3 border-t border-pclr13 dark:border-pdclr13 space-y-2">
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Gasto (ej: Leña, Botiquín, Gas)"
                  value={nuevoGasto.descripcion || ''}
                  onChange={e => setNuevoGasto({ ...nuevoGasto, descripcion: e.target.value })}
                  className="col-span-6 px-2.5 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Monto CLP"
                  value={nuevoGasto.monto_clp || ''}
                  onChange={e => setNuevoGasto({ ...nuevoGasto, monto_clp: Number(e.target.value) || 0 })}
                  className="col-span-4 px-2.5 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                />
                <button
                  type="submit"
                  className="col-span-2 bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 rounded-lg text-[0.8em] font-bold"
                >
                  +
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Lista de NNJ Asistentes y Descuentos Individuales */}
      <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl p-3 sm:p-4 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-pclr13 dark:border-pdclr13 pb-2.5">
          <div>
            <h4 className="font-bold text-[1.15em] text-pclr4 dark:text-pdclr4 flex items-center gap-2">
              <span>{readOnly ? '💳' : '📋'}</span>
              {readOnly
                ? esUsuarioNNJ
                  ? 'Mi Cuota y Descuento Individual'
                  : 'Cuota y Descuento Individual de mis Pupilos'
                : 'Asistencia de NNJ y Descuentos Individuales'}
            </h4>
            <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
              {readOnly
                ? 'Detalle privado de tu cuota de campamento y descuento por aportes individuales realizados durante el año.'
                : 'Marca los NNJ que asisten e ingresa el descuento individual de cada uno según sus aportes económicos del año.'}
            </p>
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-pclr2 dark:bg-pdclr2 border border-pclr13 dark:border-pdclr13 text-[0.8em] font-semibold text-pclr4 dark:text-pdclr4">
                ✓ {totalNnjMarcados} asistentes marcados
              </span>
              {totalNnjMarcados > 0 && totalNnjMarcados !== campamento.asistentes_nnj && (
                <button
                  type="button"
                  onClick={() => onUpdateCampamento({ asistentes_nnj: totalNnjMarcados })}
                  className="px-3 py-1 rounded-lg bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 text-[0.8em] font-semibold transition shadow-2xs"
                  title="Actualizar el conteo proyectado de NNJ con los asistentes marcados"
                >
                  Usar como conteo NNJ ({totalNnjMarcados})
                </button>
              )}
            </div>
          )}
        </div>

        {/* Vínculo con Recaudación de Tesorería */}
        <div className="p-3 rounded-xl bg-pclr2 dark:bg-pdclr2 border border-pclr13 dark:border-pdclr13 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[0.85em]">
          {campamento.recaudacion_id ? (
            <>
              <div className="space-y-0.5">
                <p className="font-semibold text-pclr4 dark:text-pdclr4 flex items-center gap-1.5">
                  <span>🏦</span> Recaudación vinculada en Tesorería:{' '}
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {campamento.recaudacion_nombre || 'Recaudación de Campamento'}
                  </span>
                </p>
                <p className="text-[0.9em] text-pclr7 dark:text-pdclr7">
                  Total recaudado validado:{' '}
                  <strong className="text-pclr4 dark:text-pdclr4">
                    ${totalRecaudadoTesoreria.toLocaleString('es-CL')}
                  </strong>
                  {!readOnly && ' • Los descuentos individuales se sincronizan automáticamente con Tesorería.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                <Link
                  href="/panel/tesoreria/recaudaciones"
                  className="px-3 py-1.5 rounded-lg border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 hover:bg-pclr3 dark:hover:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-semibold transition whitespace-nowrap"
                >
                  {readOnly ? 'Subir comprobante en Tesorería ↗' : 'Ver en Tesorería ↗'}
                </Link>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        confirm(
                          `¿Desvincular la recaudación "${campamento.recaudacion_nombre || 'actual'}" de este campamento?\n\nLa recaudación y sus pagos seguirán existiendo en Tesorería sin borrarse.`
                        )
                      ) {
                        onUpdateCampamento({
                          recaudacion_id: undefined,
                          recaudacion_nombre: undefined
                        })
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-semibold transition whitespace-nowrap"
                    title="Deshacer vinculación con esta recaudación (no elimina los datos de Tesorería)"
                  >
                    Desvincular
                  </button>
                )}
              </div>
            </>
          ) : !readOnly ? (
            <>
              <div>
                <p className="font-semibold text-pclr4 dark:text-pdclr4">
                  🏦 Este campamento aún no tiene una recaudación vinculada en Tesorería
                </p>
                <p className="text-[0.9em] text-pclr7 dark:text-pdclr7">
                  Crea una recaudación automática o vincula una existente para recibir pagos y sincronizar descuentos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {recaudacionesDisponibles.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={e => {
                      const sel = recaudacionesDisponibles.find(r => r.id === e.target.value)
                      if (sel) {
                        onUpdateCampamento({
                          recaudacion_id: sel.id,
                          recaudacion_nombre: sel.nombre
                        })
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 text-[0.95em]"
                  >
                    <option value="" disabled>Vincular existente...</option>
                    {recaudacionesDisponibles.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.nombre}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={vinculandoRecaudacion}
                  onClick={crearYVincularRecaudacion}
                  className="px-3 py-1.5 rounded-lg bg-[#cb3327] hover:bg-[#b02920] disabled:opacity-60 text-white font-semibold transition whitespace-nowrap"
                >
                  {vinculandoRecaudacion ? 'Creando...' : '+ Crear Recaudación'}
                </button>
              </div>
            </>
          ) : (
            <p className="text-pclr7 dark:text-pdclr7">
              🏦 Aún no se ha habilitado una recaudación de Tesorería para este campamento.
            </p>
          )}
        </div>

        {cargandoNnj ? (
          <p className="text-[0.85em] text-pclr7 dark:text-pdclr7 italic py-4 text-center">
            Cargando listado de NNJ...
          </p>
        ) : readOnly ? (
          /* Vista PRIVADA para NNJ o Apoderado: SOLO muestra sus propios NNJ */
          listaNnjCombinada.length === 0 ? (
            <p className="text-[0.85em] text-pclr7 dark:text-pdclr7 italic py-4 text-center">
              No hay beneficiarios vinculados a tu cuenta para mostrar en este campamento.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {listaNnjCombinada.map(p => {
                const descuento = Math.max(0, p.descuento_individual_clp || 0)
                const cuotaFinal = Math.max(0, resultado.cuotaPorPersona - descuento)
                const pagado = pagosPorUsuario[p.perfil_id] || 0
                const saldoPendiente = Math.max(0, cuotaFinal - pagado)
                return (
                  <div
                    key={p.perfil_id}
                    className="p-4 rounded-xl bg-pclr2 dark:bg-pdclr2 border border-pclr13 dark:border-pdclr13 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[1.05em] text-pclr4 dark:text-pdclr4">
                          {p.nombre_completo}
                        </p>
                        {p.unidad_nombre && (
                          <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">{p.unidad_nombre}</p>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[0.8em] font-semibold ${
                          p.asiste
                            ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7'
                        }`}
                      >
                        {p.asiste ? '✓ Asiste' : 'Sin confirmar'}
                      </span>
                    </div>

                    <div className={`grid ${campamento.recaudacion_id ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2 text-center pt-2 border-t border-pclr13 dark:border-pdclr13`}>
                      <div>
                        <span className="block text-[0.8em] text-pclr7 dark:text-pdclr7">Cuota Base</span>
                        <span className="font-bold text-pclr4 dark:text-pdclr4">
                          ${resultado.cuotaPorPersona.toLocaleString('es-CL')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[0.8em] text-pclr7 dark:text-pdclr7">Descuento Ind.</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          -${descuento.toLocaleString('es-CL')}
                        </span>
                      </div>
                      {campamento.recaudacion_id && (
                        <div>
                          <span className="block text-[0.8em] text-pclr7 dark:text-pdclr7">Pagado</span>
                          <span className="font-bold text-blue-600 dark:text-blue-400">
                            ${pagado.toLocaleString('es-CL')}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="block text-[0.8em] text-pclr7 dark:text-pdclr7">
                          {campamento.recaudacion_id ? 'Saldo Pendiente' : 'Total a Pagar'}
                        </span>
                        <span className="font-black text-[1.1em] text-[#001558]">
                          ${(campamento.recaudacion_id ? saldoPendiente : cuotaFinal).toLocaleString('es-CL')}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        ) : (
          /* Vista de GESTIÓN para Dirigentes / Guiadoras / Admin */
          <>
            <div className="flex flex-col sm:flex-row gap-2 justify-between">
              <input
                type="text"
                value={busquedaNnj}
                onChange={e => setBusquedaNnj(e.target.value)}
                placeholder="Buscar NNJ por nombre o unidad..."
                className="w-full sm:w-72 px-3 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.85em]"
              />
              {unidadesDisponiblesNnj.length > 1 && (
                <select
                  value={filtroUnidadNnj}
                  onChange={e => setFiltroUnidadNnj(e.target.value)}
                  className="w-full sm:w-52 px-3 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.85em]"
                >
                  <option value="todas">Todas las unidades</option>
                  {unidadesDisponiblesNnj.map(u => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {listaNnjFiltrada.length === 0 ? (
              <p className="text-[0.85em] text-pclr7 dark:text-pdclr7 italic py-4 text-center">
                No se encontraron NNJ registrados.
              </p>
            ) : (
              <div className="overflow-x-auto border border-pclr13 dark:border-pdclr13 rounded-xl">
                <table className="w-full text-left border-collapse text-[0.85em]">
                  <thead>
                    <tr className="bg-pclr2 dark:bg-pdclr2 border-b border-pclr13 dark:border-pdclr13 text-pclr7 dark:text-pdclr7 font-semibold whitespace-nowrap">
                      <th className="px-3 py-2 text-center w-16">Asiste</th>
                      <th className="px-3 py-2">NNJ</th>
                      <th className="px-3 py-2">Unidad</th>
                      <th className="px-3 py-2 text-right">Cuota Base</th>
                      <th className="px-3 py-2 text-right">Descuento Individual ($ CLP)</th>
                      <th className="px-3 py-2 text-right">Cuota Final</th>
                      {campamento.recaudacion_id && (
                        <>
                          <th className="px-3 py-2 text-right">Pagado (Tesorería)</th>
                          <th className="px-3 py-2 text-right">Saldo Pendiente</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pclr13 dark:divide-pdclr13">
                    {listaNnjFiltrada.map(p => {
                      const descuento = Math.max(0, p.descuento_individual_clp || 0)
                      const cuotaFinal = Math.max(0, resultado.cuotaPorPersona - descuento)
                      const pagado = pagosPorUsuario[p.perfil_id] || 0
                      const saldoPendiente = Math.max(0, cuotaFinal - pagado)
                      return (
                        <tr
                          key={p.perfil_id}
                          className={`transition ${
                            p.asiste
                              ? 'bg-emerald-50/30 dark:bg-emerald-950/10'
                              : 'hover:bg-pclr2/50 dark:hover:bg-pdclr2/50'
                          }`}
                        >
                          <td className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={p.asiste}
                              onChange={e => actualizarParticipanteNnj(p, { asiste: e.target.checked })}
                              className="w-4 h-4 rounded border-pclr13 dark:border-pdclr13 text-[#001558] focus:ring-[#001558] cursor-pointer"
                            />
                          </td>
                          <td className="px-3 py-2 font-semibold text-pclr4 dark:text-pdclr4 whitespace-nowrap">
                            {p.nombre_completo}
                          </td>
                          <td className="px-3 py-2 text-pclr7 dark:text-pdclr7 whitespace-nowrap">
                            {p.unidad_nombre || '—'}
                          </td>
                          <td className="px-3 py-2 text-right text-pclr7 dark:text-pdclr7 whitespace-nowrap">
                            ${resultado.cuotaPorPersona.toLocaleString('es-CL')}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            <div className="inline-flex items-center relative">
                              <span className="absolute left-2 text-emerald-700 dark:text-emerald-400 font-bold">-$</span>
                              <input
                                type="number"
                                min={0}
                                step={1000}
                                value={p.descuento_individual_clp || 0}
                                onChange={e =>
                                  actualizarParticipanteNnj(p, {
                                    descuento_individual_clp: Math.max(0, Number(e.target.value) || 0)
                                  })
                                }
                                onBlur={e =>
                                  sincronizarDescuentoEnTesoreria(
                                    p.perfil_id,
                                    Math.max(0, Number(e.target.value) || 0)
                                  )
                                }
                                className="w-28 pl-7 pr-2 py-1 text-right font-bold border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-emerald-700 dark:text-emerald-400"
                              />
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-pclr4 dark:text-pdclr4 whitespace-nowrap">
                            {p.asiste ? `$${cuotaFinal.toLocaleString('es-CL')}` : '—'}
                          </td>
                          {campamento.recaudacion_id && (
                            <>
                              <td className="px-3 py-2 text-right font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                                {p.asiste ? `$${pagado.toLocaleString('es-CL')}` : '—'}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-[#001558] whitespace-nowrap">
                                {p.asiste ? `$${saldoPendiente.toLocaleString('es-CL')}` : '—'}
                              </td>
                            </>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                  {totalNnjMarcados > 0 && (
                    <tfoot>
                      <tr className="bg-pclr2 dark:bg-pdclr2 border-t border-pclr13 dark:border-pdclr13 font-bold text-pclr4 dark:text-pdclr4">
                        <td colSpan={3} className="px-3 py-2">
                          Totales ({totalNnjMarcados} NNJ asistentes)
                        </td>
                        <td className="px-3 py-2 text-right">
                          ${(totalNnjMarcados * resultado.cuotaPorPersona).toLocaleString('es-CL')}
                        </td>
                        <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">
                          -${resultado.totalDescuentosIndividuales.toLocaleString('es-CL')}
                        </td>
                        <td className="px-3 py-2 text-right">
                          $
                          {listaNnjCombinada
                            .filter(p => p.asiste)
                            .reduce(
                              (sum, p) => sum + Math.max(0, resultado.cuotaPorPersona - Math.max(0, p.descuento_individual_clp || 0)),
                              0
                            )
                            .toLocaleString('es-CL')}
                        </td>
                        {campamento.recaudacion_id && (
                          <>
                            <td className="px-3 py-2 text-right text-blue-600 dark:text-blue-400">
                              $
                              {listaNnjCombinada
                                .filter(p => p.asiste)
                                .reduce((sum, p) => sum + (pagosPorUsuario[p.perfil_id] || 0), 0)
                                .toLocaleString('es-CL')}
                            </td>
                            <td className="px-3 py-2 text-right text-[#001558]">
                              $
                              {listaNnjCombinada
                                .filter(p => p.asiste)
                                .reduce((sum, p) => {
                                  const cuotaF = Math.max(0, resultado.cuotaPorPersona - Math.max(0, p.descuento_individual_clp || 0))
                                  return sum + Math.max(0, cuotaF - (pagosPorUsuario[p.perfil_id] || 0))
                                }, 0)
                                .toLocaleString('es-CL')}
                            </td>
                          </>
                        )}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

