'use client'

import React, { useState, useEffect, useMemo } from 'react'
import type { CotizacionLugarItem, FotoCotizacionLugar } from '@/types/campamento-preparacion'
import { db } from '@/lib/db'
import { formatearFechaDDMMYYYY } from '@/utils/campamento-presupuesto-global'
import {
  guardarArchivoCampamento,
  obtenerDataUrlArchivo,
  obtenerDataUrlsBatch
} from '@/utils/campamento-archivos'

const hoyISO = () => new Date().toISOString().split('T')[0]

const tieneBanos = (l: CotizacionLugarItem) => l.tiene_banos ?? l.tiene_banos_letrinas ?? false
const tieneLetrinas = (l: CotizacionLugarItem) => l.tiene_letrinas ?? false

const claveLugar = (l: Pick<CotizacionLugarItem, 'nombre_lugar' | 'comuna_region'>) =>
  `${(l.nombre_lugar || '').trim().toLowerCase()}|${(l.comuna_region || '').trim().toLowerCase()}`

const aplicarMascaraTelefono = (val: string) => {
  let d = val.replace(/\D/g, '')
  if (d.startsWith('56')) d = d.slice(2)
  d = d.slice(0, 9)
  if (d.length > 0) {
    let f = '+56 ' + d.substring(0, 1)
    if (d.length > 1) f += ' ' + d.substring(1, 5)
    if (d.length > 5) f += ' ' + d.substring(5, 9)
    return f
  }
  return ''
}

const normalizarUrl = (valor: string) => {
  const limpio = valor.trim()
  if (!limpio) return ''
  if (/^https?:\/\//i.test(limpio)) return limpio
  return `https://${limpio}`
}

const pareceUrl = (valor: string) => /^(https?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,})/i.test(valor.trim())

interface Props {
  cotizaciones: CotizacionLugarItem[]
  lugarAdjudicadoId?: string
  totalAsistentes: number
  diasTotales: number
  onUpdateCotizaciones: (cotizaciones: CotizacionLugarItem[], adjudicadoId?: string) => void
  readOnly?: boolean
  puedeAportarCotizaciones?: boolean
  currentUserId?: string
  currentUserNombre?: string
}

export const CampamentoEstadiaTab: React.FC<Props> = ({
  cotizaciones,
  lugarAdjudicadoId,
  totalAsistentes,
  diasTotales,
  onUpdateCotizaciones,
  readOnly = false,
  puedeAportarCotizaciones = false,
  currentUserId,
  currentUserNombre
}) => {
  const puedeCrearCotizacion = !readOnly || puedeAportarCotizaciones
  const puedeGestionarCotizacion = (lugar: CotizacionLugarItem) =>
    !readOnly || (puedeAportarCotizaciones && !!currentUserId && lugar.creado_por_id === currentUserId)

  const [editandoLugar, setEditandoLugar] = useState<CotizacionLugarItem | null>(null)
  const [editandoDesdeHistorico, setEditandoDesdeHistorico] = useState(false)
  const [fotosCache, setFotosCache] = useState<Record<string, string>>({})
  const [lugaresHistoricos, setLugaresHistoricos] = useState<CotizacionLugarItem[]>([])
  const [filtroHistorico, setFiltroHistorico] = useState('')
  const [ordenColumna, setOrdenColumna] = useState<'fecha_cotizacion' | 'nombre_lugar' | 'comuna_region' | 'valor_unitario_clp'>('fecha_cotizacion')
  const [ordenAsc, setOrdenAsc] = useState(false)

  // Cargar histórico persistente de lugares cotizados (Dexie histórico + todos los campamentos)
  useEffect(() => {
    let cancelado = false
    async function cargarHistorico() {
      try {
        const [guardados, campamentos] = await Promise.all([
          db.campamento_lugares_historico.toArray(),
          db.campamento_preparaciones.toArray()
        ])
        const todos: CotizacionLugarItem[] = [...guardados]
        campamentos.forEach(c => {
          ;(c.cotizaciones_lugar || []).forEach(l => todos.push(l))
        })

        // Deduplicar por nombre + comuna conservando la cotización más reciente
        const mapa = new Map<string, CotizacionLugarItem>()
        for (const item of todos) {
          if (!item.nombre_lugar?.trim()) continue
          const clave = claveLugar(item)
          const existente = mapa.get(clave)
          if (!existente) {
            mapa.set(clave, item)
          } else {
            const fechaItem = item.fecha_cotizacion || ''
            const fechaExistente = existente.fecha_cotizacion || ''
            if (fechaItem >= fechaExistente) {
              mapa.set(clave, item)
            }
          }
        }

        if (!cancelado) {
          setLugaresHistoricos(Array.from(mapa.values()))
        }
      } catch (err) {
        console.warn('Error cargando histórico de lugares:', err)
      }
    }
    cargarHistorico()
    return () => {
      cancelado = true
    }
  }, [cotizaciones])

  const clavesEnCampamentoActual = useMemo(() => {
    return new Set(cotizaciones.map(l => claveLugar(l)))
  }, [cotizaciones])

  const historicoFiltradoYOrdenado = useMemo(() => {
    const q = filtroHistorico.trim().toLowerCase()
    const filtrados = lugaresHistoricos.filter(l => {
      if (!q) return true
      return (
        (l.nombre_lugar || '').toLowerCase().includes(q) ||
        (l.comuna_region || '').toLowerCase().includes(q) ||
        (l.contacto_nombre || '').toLowerCase().includes(q)
      )
    })

    return [...filtrados].sort((a, b) => {
      let cmp = 0
      if (ordenColumna === 'valor_unitario_clp') {
        cmp = (a.valor_unitario_clp || 0) - (b.valor_unitario_clp || 0)
      } else {
        const va = String(a[ordenColumna] || '').toLowerCase()
        const vb = String(b[ordenColumna] || '').toLowerCase()
        cmp = va.localeCompare(vb, 'es')
      }
      return ordenAsc ? cmp : -cmp
    })
  }, [lugaresHistoricos, filtroHistorico, ordenColumna, ordenAsc])

  const toggleOrden = (col: typeof ordenColumna) => {
    if (ordenColumna === col) {
      setOrdenAsc(prev => !prev)
    } else {
      setOrdenColumna(col)
      setOrdenAsc(col !== 'fecha_cotizacion')
    }
  }

  const incluirDesdeHistorico = (lugar: CotizacionLugarItem) => {
    if (!puedeCrearCotizacion) return
    if (clavesEnCampamentoActual.has(claveLugar(lugar))) return

    const montoTotal =
      lugar.modalidad_cobro === 'por_persona_dia'
        ? totalAsistentes * Math.max(1, diasTotales) * lugar.valor_unitario_clp
        : lugar.valor_unitario_clp

    const copia: CotizacionLugarItem = {
      ...lugar,
      id: `lug-${Date.now()}`,
      adjudicada: false,
      monto_total_calculado_clp: montoTotal,
      fotos: [...(lugar.fotos || [])],
      creado_por_id: currentUserId || lugar.creado_por_id,
      creado_por_nombre: currentUserNombre || lugar.creado_por_nombre
    }

    onUpdateCotizaciones([...cotizaciones, copia], lugarAdjudicadoId)
  }

  // Cargar miniaturas de fotos almacenadas en `campamento_archivos` solo para las tarjetas visibles y el modal
  useEffect(() => {
    const idsFaltantes = new Set<string>()
    const revisarFotos = (fotos?: FotoCotizacionLugar[]) => {
      ;(fotos || []).forEach(f => {
        if (!f.data_url && !fotosCache[f.id]) {
          idsFaltantes.add(f.id)
        }
      })
    }
    cotizaciones.forEach(c => revisarFotos(c.fotos))
    if (editandoLugar) revisarFotos(editandoLugar.fotos)

    if (idsFaltantes.size === 0) return

    let cancelado = false
    obtenerDataUrlsBatch(Array.from(idsFaltantes))
      .then(nuevas => {
        if (!cancelado && Object.keys(nuevas).length > 0) {
          setFotosCache(prev => ({ ...prev, ...nuevas }))
        }
      })
      .catch(err => console.warn('Error cargando miniaturas de fotos:', err))

    return () => {
      cancelado = true
    }
  }, [cotizaciones, editandoLugar, fotosCache])

  const handleAdjuntarFotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!editandoLugar || files.length === 0) return

    const MAX_BYTES = 10 * 1024 * 1024 // 10 MB por imagen
    const nuevasFotos: FotoCotizacionLugar[] = []
    const nuevasCache: Record<string, string> = {}

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        alert(`El archivo "${file.name}" no es una imagen válida.`)
        continue
      }
      if (file.size > MAX_BYTES) {
        alert(`La foto "${file.name}" supera el límite de 10 MB y no fue adjuntada.`)
        continue
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      })
      const fotoId = `foto-lug-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const mime = file.type || 'image/jpeg'
      await guardarArchivoCampamento({
        id: fotoId,
        nombre: file.name,
        tipo_mime: mime,
        tamano_bytes: file.size,
        data_url: dataUrl
      })
      nuevasCache[fotoId] = dataUrl
      nuevasFotos.push({
        id: fotoId,
        nombre: file.name,
        tipo_mime: mime,
        tamano_bytes: file.size,
        fecha_subida: new Date().toISOString()
      })
    }

    if (nuevasFotos.length > 0) {
      setFotosCache(prev => ({ ...prev, ...nuevasCache }))
      setEditandoLugar(prev =>
        prev
          ? { ...prev, fotos: [...(prev.fotos || []), ...nuevasFotos] }
          : prev
      )
    }
  }

  const handleEliminarFoto = (fotoId: string) => {
    setEditandoLugar(prev =>
      prev
        ? { ...prev, fotos: (prev.fotos || []).filter(f => f.id !== fotoId) }
        : prev
    )
  }

  const handleAbrirFoto = async (foto: FotoCotizacionLugar) => {
    try {
      const dataUrl = await obtenerDataUrlArchivo(foto.id, foto.data_url || fotosCache[foto.id])
      if (!dataUrl) {
        alert('No se encontró la fotografía.')
        return
      }
      const [header, base64] = dataUrl.split(',')
      const mimeMatch = header?.match(/:(.*?);/)
      const mime = foto.tipo_mime || mimeMatch?.[1] || 'image/jpeg'
      const binary = atob(base64 || '')
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: mime })
      const objectUrl = URL.createObjectURL(blob)
      window.open(objectUrl, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
    } catch (err) {
      console.error('Error abriendo foto:', err)
      alert('No se pudo abrir la fotografía.')
    }
  }

  const adjudicarLugar = (id: string) => {
    if (readOnly) return
    const actualizadas = cotizaciones.map(l => ({
      ...l,
      adjudicada: l.id === id
    }))
    onUpdateCotizaciones(actualizadas, id)
  }

  const abrirEditarHistorico = (lugar: CotizacionLugarItem) => {
    if (!puedeGestionarCotizacion(lugar)) return
    setEditandoDesdeHistorico(true)
    setEditandoLugar({
      ...lugar,
      tiene_banos: tieneBanos(lugar),
      tiene_letrinas: tieneLetrinas(lugar),
      fecha_cotizacion: lugar.fecha_cotizacion || hoyISO(),
      fotos: [...(lugar.fotos || [])]
    })
  }

  const eliminarHistorico = async (lugar: CotizacionLugarItem) => {
    if (!puedeGestionarCotizacion(lugar)) return
    const claveObjetivo = claveLugar(lugar)
    const estaEnActual = clavesEnCampamentoActual.has(claveObjetivo)
    const msg = estaEnActual
      ? `¿Eliminar permanentemente "${lugar.nombre_lugar}" del histórico y también del campamento actual?`
      : `¿Eliminar permanentemente "${lugar.nombre_lugar}" del histórico de lugares?`
    if (!confirm(msg)) return

    try {
      // Eliminar de la tabla histórica (por id y por clave equivalente)
      const todosHist = await db.campamento_lugares_historico.toArray()
      const idsABorrar = todosHist
        .filter(h => h.id === lugar.id || claveLugar(h) === claveObjetivo)
        .map(h => h.id)
      if (idsABorrar.length > 0) {
        await db.campamento_lugares_historico.bulkDelete(idsABorrar)
      }

      // Quitar también del estado local del histórico
      setLugaresHistoricos(prev => prev.filter(h => h.id !== lugar.id && claveLugar(h) !== claveObjetivo))

      // Si también estaba en el campamento actual, quitarlo
      if (estaEnActual) {
        const nuevas = cotizaciones.filter(c => c.id !== lugar.id && claveLugar(c) !== claveObjetivo)
        const adjudicadoEliminado = cotizaciones.some(
          c => c.id === lugarAdjudicadoId && (c.id === lugar.id || claveLugar(c) === claveObjetivo)
        )
        onUpdateCotizaciones(nuevas, adjudicadoEliminado ? undefined : lugarAdjudicadoId)
      }
    } catch (err) {
      console.error('Error eliminando lugar del histórico:', err)
      alert('No se pudo eliminar el lugar del histórico.')
    }
  }

  const guardarLugar = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editandoLugar) return

    const index = cotizaciones.findIndex(l => l.id === editandoLugar.id)
    if (editandoDesdeHistorico) {
      if (!puedeGestionarCotizacion(editandoLugar)) return
    } else if (index >= 0) {
      if (!puedeGestionarCotizacion(cotizaciones[index])) return
    } else if (!puedeCrearCotizacion) {
      return
    }

    // Calcular monto total estimado
    let montoTotal = editandoLugar.valor_unitario_clp
    if (editandoLugar.modalidad_cobro === 'por_persona_dia') {
      montoTotal = totalAsistentes * Math.max(1, diasTotales) * editandoLugar.valor_unitario_clp
    }

    const banos = editandoLugar.tiene_banos ?? editandoLugar.tiene_banos_letrinas ?? false
    const letrinas = editandoLugar.tiene_letrinas ?? false

    const lugarListo: CotizacionLugarItem =
      index >= 0
        ? {
            ...editandoLugar,
            tiene_banos: banos,
            tiene_letrinas: letrinas,
            tiene_banos_letrinas: banos || letrinas,
            fecha_cotizacion: editandoLugar.fecha_cotizacion || hoyISO(),
            adjudicada: readOnly ? cotizaciones[index].adjudicada : editandoLugar.adjudicada,
            monto_total_calculado_clp: montoTotal
          }
        : {
            ...editandoLugar,
            tiene_banos: banos,
            tiene_letrinas: letrinas,
            tiene_banos_letrinas: banos || letrinas,
            fecha_cotizacion: editandoLugar.fecha_cotizacion || hoyISO(),
            creado_por_id: editandoLugar.creado_por_id || currentUserId,
            creado_por_nombre: editandoLugar.creado_por_nombre || currentUserNombre,
            adjudicada: readOnly ? false : editandoLugar.adjudicada,
            monto_total_calculado_clp: montoTotal
          }

    // Persistir también en el catálogo histórico global de lugares
    const registroHistorico = { ...lugarListo, adjudicada: false }
    db.campamento_lugares_historico
      .put(registroHistorico)
      .catch(err => console.warn('Error guardando lugar en histórico:', err))

    if (editandoDesdeHistorico) {
      setLugaresHistoricos(prev => {
        const existeIdx = prev.findIndex(h => h.id === registroHistorico.id)
        if (existeIdx >= 0) {
          const copia = [...prev]
          copia[existeIdx] = registroHistorico
          return copia
        }
        return [registroHistorico, ...prev]
      })

      // Si también estaba incluido en el campamento actual, sincronizarlo sin duplicarlo
      const matchActualIdx = cotizaciones.findIndex(
        c => c.id === lugarListo.id || claveLugar(c) === claveLugar(lugarListo)
      )
      if (matchActualIdx >= 0) {
        const nuevas = [...cotizaciones]
        nuevas[matchActualIdx] = {
          ...lugarListo,
          id: cotizaciones[matchActualIdx].id,
          adjudicada: cotizaciones[matchActualIdx].adjudicada
        }
        onUpdateCotizaciones(nuevas, lugarAdjudicadoId)
      }

      setEditandoLugar(null)
      setEditandoDesdeHistorico(false)
      return
    }

    let nuevas: CotizacionLugarItem[]
    if (index >= 0) {
      nuevas = [...cotizaciones]
      nuevas[index] = lugarListo
    } else {
      nuevas = [...cotizaciones, lugarListo]
    }

    onUpdateCotizaciones(nuevas, !readOnly && lugarListo.adjudicada ? lugarListo.id : lugarAdjudicadoId)
    setEditandoLugar(null)
    setEditandoDesdeHistorico(false)
  }

  const eliminarLugar = (id: string) => {
    const objetivo = cotizaciones.find(l => l.id === id)
    if (!objetivo || !puedeGestionarCotizacion(objetivo)) return
    if (confirm('¿Quitar esta cotización del campamento actual? (El lugar permanecerá en el histórico inferior)')) {
      // Asegurar que permanezca en el histórico antes de quitarlo del campamento actual
      db.campamento_lugares_historico
        .put({ ...objetivo, adjudicada: false })
        .catch(err => console.warn('Error respaldando lugar en histórico:', err))
      const nuevas = cotizaciones.filter(l => l.id !== id)
      const nuevoAdjudicadoId = lugarAdjudicadoId === id ? undefined : lugarAdjudicadoId
      onUpdateCotizaciones(nuevas, nuevoAdjudicadoId)
    }
  }

  return (
    <div className="space-y-6 text-[1em]">
      <div className="flex justify-between items-center border-b border-pclr13 dark:border-pdclr13 pb-3 flex-wrap gap-2">
        <div>
          <h3 className="text-[1.2em] font-semibold text-pclr4 dark:text-pdclr4 flex items-center gap-2">
            <span>🏕️</span> Cotizaciones de Terrenos y Sitios de Campamento
          </h3>
          <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
            Compara recintos, tarifas por persona o globales y requisitos sanitarios de campamento.
          </p>
        </div>

        {puedeCrearCotizacion && (
          <button
            onClick={() => {
              setEditandoDesdeHistorico(false)
              setEditandoLugar({
                id: `lug-${Date.now()}`,
                nombre_lugar: '',
                comuna_region: '',
                contacto_nombre: '',
                telefono: '',
                modalidad_cobro: 'por_persona_dia',
                valor_unitario_clp: 2500,
                monto_total_calculado_clp: 0,
                tiene_agua_potable: true,
                tiene_banos_letrinas: true,
                tiene_banos: true,
                tiene_letrinas: false,
                tiene_luz_electrica: false,
                tiene_duchas: false,
                tiene_agua_caliente: false,
                permite_fogatas: false,
                es_uso_exclusivo: false,
                fecha_cotizacion: hoyISO(),
                cercania_posta_km: undefined,
                cercania_carabineros_km: undefined,
                fotos: [],
                redes_sociales: '',
                sitio_web: '',
                creado_por_id: currentUserId,
                creado_por_nombre: currentUserNombre,
                adjudicada: !readOnly && cotizaciones.length === 0
              })
            }}
            className="px-4 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-xl font-medium text-[0.9em] transition hover:opacity-90"
          >
            + Nueva Cotización de Terreno
          </button>
        )}
      </div>

      {cotizaciones.length === 0 ? (
        <div className="bg-pclr1 dark:bg-pdclr1 border border-dashed border-pclr13 dark:border-pdclr13 rounded-2xl p-12 text-center space-y-3">
          <span className="text-4xl">🏕️</span>
          <h4 className="font-semibold text-pclr4 dark:text-pdclr4 text-[1.2em]">
            No hay cotizaciones de terreno ingresadas
          </h4>
          <p className="text-pclr7 dark:text-pdclr7 max-w-md mx-auto text-[0.9em]">
            Agrega las opciones de campings, fundos o recintos scouts cotizados para seleccionar el definitivo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cotizaciones.map(l => {
            const esAdjudicado = l.id === lugarAdjudicadoId || l.adjudicada
            const costoTotalCalculado =
              l.modalidad_cobro === 'por_persona_dia'
                ? totalAsistentes * Math.max(1, diasTotales) * l.valor_unitario_clp
                : l.valor_unitario_clp

            return (
              <div
                key={l.id}
                className={`border-2 rounded-2xl p-5 bg-pclr1 dark:bg-pdclr1 transition flex flex-col justify-between ${
                  esAdjudicado
                    ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/10 shadow-md ring-2 ring-emerald-400/20'
                    : 'border-pclr13 dark:border-pdclr13 hover:border-pclr13 dark:hover:border-pdclr13'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-[1.2em] text-pclr4 dark:text-pdclr4">
                          {l.nombre_lugar || 'Lugar Sin Nombre'}
                        </h4>
                        {esAdjudicado && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[0.8em] uppercase tracking-wider">
                            ✓ Terreno Adjudicado
                          </span>
                        )}
                      </div>
                      <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                        📍 {l.comuna_region || 'Ubicación no especificada'}
                      </p>
                      {l.fecha_cotizacion && (
                        <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                          📅 Cotizado el <strong className="text-pclr4 dark:text-pdclr4">{formatearFechaDDMMYYYY(l.fecha_cotizacion)}</strong>
                        </p>
                      )}
                      {(l.contacto_nombre || l.telefono) && (
                        <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                          Contacto: {l.contacto_nombre} {l.telefono ? `(${l.telefono})` : ''}
                        </p>
                      )}
                      {l.creado_por_nombre && (
                        <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 mt-0.5">
                          👤 Aportada por <strong className="text-pclr4 dark:text-pdclr4">{l.creado_por_nombre}</strong>
                        </p>
                      )}
                    </div>

                    {puedeGestionarCotizacion(l) && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditandoDesdeHistorico(false)
                            setEditandoLugar({
                              ...l,
                              tiene_banos: tieneBanos(l),
                              tiene_letrinas: tieneLetrinas(l),
                              fecha_cotizacion: l.fecha_cotizacion || hoyISO(),
                              fotos: [...(l.fotos || [])]
                            })
                          }}
                          className="p-1.5 hover:bg-pclr3 dark:hover:bg-pdclr3 rounded text-pclr7 dark:text-pdclr7 text-[0.9em]"
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => eliminarLugar(l.id)}
                          className="p-1.5 hover:bg-pclr3 dark:hover:bg-pdclr3 rounded text-red-500 text-[0.9em]"
                          title="Eliminar"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Resumen de costos */}
                  <div className="grid grid-cols-2 gap-2 bg-pclr2 dark:bg-pdclr2 p-3 rounded-xl text-center">
                    <div>
                      <span className="text-[0.8em] uppercase text-pclr7 dark:text-pdclr7 font-semibold block">Modalidad</span>
                      <span className="font-bold text-[0.9em] text-pclr4 dark:text-pdclr4">
                        {l.modalidad_cobro === 'por_persona_dia'
                          ? `$${l.valor_unitario_clp.toLocaleString('es-CL')} / persona / día`
                          : 'Tarifa Global Fija'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[0.8em] uppercase text-pclr7 dark:text-pdclr7 font-semibold block">
                        Costo Total ({diasTotales} días, {totalAsistentes} asis.)
                      </span>
                      <span className="font-black text-[1.25em] text-[#001558]">
                        ${costoTotalCalculado.toLocaleString('es-CL')}
                      </span>
                    </div>
                  </div>

                  {/* Factibilidad técnica e higiene */}
                  <div className="flex flex-wrap gap-2 text-[0.8em]">
                    <span className={`px-2 py-0.5 rounded-full ${l.tiene_agua_potable ? 'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300' : 'bg-red-100 text-red-700'}`}>
                      {l.tiene_agua_potable ? '💧 Agua Potable' : '⚠️ Sin Agua Potable'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full ${tieneBanos(l) ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7'}`}>
                      {tieneBanos(l) ? '🚻 Tiene Baños' : 'Sin Baños'}
                    </span>
                    {tieneLetrinas(l) && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300">
                        🚽 Tiene Letrinas
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded-full ${l.tiene_luz_electrica ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' : 'bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7'}`}>
                      {l.tiene_luz_electrica ? '⚡ Electricidad' : 'Sin Electricidad'}
                    </span>
                    {l.tiene_duchas && (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300">
                        🚿 Duchas
                      </span>
                    )}
                    {l.tiene_agua_caliente && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300">
                        🌡️ Agua Caliente
                      </span>
                    )}
                    {l.permite_fogatas && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
                        🔥 Permite Fogatas
                      </span>
                    )}
                    {l.es_uso_exclusivo && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold">
                        🔒 Uso Exclusivo
                      </span>
                    )}
                    {l.cercania_posta_km !== undefined && (
                      <span className="px-2 py-0.5 rounded-full bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7">
                        🏥 Centro de salud a {l.cercania_posta_km} km
                      </span>
                    )}
                    {l.cercania_carabineros_km !== undefined && (
                      <span className="px-2 py-0.5 rounded-full bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7">
                        🚓 Carabineros a {l.cercania_carabineros_km} km
                      </span>
                    )}
                  </div>

                  {/* Sitio web y redes sociales */}
                  {(l.sitio_web || l.redes_sociales) && (
                    <div className="flex flex-wrap gap-2 text-[0.8em]">
                      {l.sitio_web && (
                        <a
                          href={normalizarUrl(l.sitio_web)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:underline flex items-center gap-1"
                        >
                          <span>🌐</span> Sitio web <span>↗</span>
                        </a>
                      )}
                      {l.redes_sociales && (
                        pareceUrl(l.redes_sociales) ? (
                          <a
                            href={normalizarUrl(l.redes_sociales)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 hover:underline flex items-center gap-1"
                          >
                            <span>📱</span> Redes sociales <span>↗</span>
                          </a>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 flex items-center gap-1">
                            <span>📱</span> {l.redes_sociales}
                          </span>
                        )
                      )}
                    </div>
                  )}

                  {/* Fotos del lugar */}
                  {l.fotos && l.fotos.length > 0 && (
                    <div className="pt-2 border-t border-pclr13 dark:border-pdclr13 space-y-1.5">
                      <p className="text-[0.8em] font-semibold text-pclr7 dark:text-pdclr7">
                        📷 Fotos del lugar ({l.fotos.length})
                      </p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {l.fotos.map(foto => (
                          <button
                            key={foto.id}
                            type="button"
                            onClick={() => handleAbrirFoto(foto)}
                            className="relative aspect-square rounded-lg overflow-hidden border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 hover:opacity-90 transition"
                            title={`Ver ${foto.nombre}`}
                          >
                            <img
                              src={foto.data_url || fotosCache[foto.id] || ''}
                              alt={foto.nombre}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {l.observaciones && (
                    <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 italic">"{l.observaciones}"</p>
                  )}
                </div>

                {(esAdjudicado || !readOnly) && (
                  <div className="pt-4 border-t border-pclr13 dark:border-pdclr13 mt-3">
                    {esAdjudicado ? (
                      <div className="text-center py-2 bg-emerald-600 text-white font-bold rounded-xl text-[0.9em] flex items-center justify-center gap-2">
                        <span>✓</span> Terreno Definitivo Seleccionado
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => adjudicarLugar(l.id)}
                        className="w-full py-2 bg-pclr3 dark:bg-pdclr3 hover:bg-emerald-600 hover:text-white text-pclr4 dark:text-pdclr4 font-semibold rounded-xl text-[0.9em] transition flex items-center justify-center gap-2"
                      >
                        <span>⭐</span> Marcar como Terreno Definitivo
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Histórico de Lugares Cotizados (Vista tipo Excel) */}
      {lugaresHistoricos.length > 0 && (
        <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-pclr13 dark:border-pdclr13 pb-3">
            <div>
              <h4 className="font-semibold text-[1.1em] text-pclr4 dark:text-pdclr4 flex items-center gap-2">
                <span>📋</span> Histórico de Lugares Cotizados ({lugaresHistoricos.length})
              </h4>
              <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                Registro permanente de terrenos cotizados anteriormente. Puedes incluir cualquiera en la cotización de este campamento.
              </p>
            </div>
            <input
              type="text"
              value={filtroHistorico}
              onChange={e => setFiltroHistorico(e.target.value)}
              placeholder="Buscar lugar, comuna o contacto..."
              className="w-full sm:w-64 px-3 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.85em]"
            />
          </div>

          <div className="overflow-x-auto border border-pclr13 dark:border-pdclr13 rounded-xl">
            <table className="w-full text-left border-collapse text-[0.85em]">
              <thead>
                <tr className="bg-pclr2 dark:bg-pdclr2 border-b border-pclr13 dark:border-pdclr13 text-pclr7 dark:text-pdclr7 font-semibold whitespace-nowrap">
                  <th
                    onClick={() => toggleOrden('fecha_cotizacion')}
                    className="px-3 py-2 cursor-pointer hover:text-pclr4 dark:hover:text-pdclr4 select-none"
                  >
                    Fecha Cotiz. {ordenColumna === 'fecha_cotizacion' ? (ordenAsc ? '▲' : '▼') : ''}
                  </th>
                  <th
                    onClick={() => toggleOrden('nombre_lugar')}
                    className="px-3 py-2 cursor-pointer hover:text-pclr4 dark:hover:text-pdclr4 select-none"
                  >
                    Lugar {ordenColumna === 'nombre_lugar' ? (ordenAsc ? '▲' : '▼') : ''}
                  </th>
                  <th
                    onClick={() => toggleOrden('comuna_region')}
                    className="px-3 py-2 cursor-pointer hover:text-pclr4 dark:hover:text-pdclr4 select-none"
                  >
                    Comuna / Región {ordenColumna === 'comuna_region' ? (ordenAsc ? '▲' : '▼') : ''}
                  </th>
                  <th
                    onClick={() => toggleOrden('valor_unitario_clp')}
                    className="px-3 py-2 cursor-pointer hover:text-pclr4 dark:hover:text-pdclr4 select-none text-right"
                  >
                    Tarifa {ordenColumna === 'valor_unitario_clp' ? (ordenAsc ? '▲' : '▼') : ''}
                  </th>
                  <th className="px-3 py-2">Contacto</th>
                  <th className="px-3 py-2">Teléfono</th>
                  <th className="px-2 py-2 text-center">Agua Pot.</th>
                  <th className="px-2 py-2 text-center">Baños</th>
                  <th className="px-2 py-2 text-center">Letrinas</th>
                  <th className="px-2 py-2 text-center">Electr.</th>
                  <th className="px-2 py-2 text-center">Duchas</th>
                  <th className="px-2 py-2 text-center">Agua Cal.</th>
                  <th className="px-2 py-2 text-center">Fogatas</th>
                  <th className="px-2 py-2 text-center">Exclusivo</th>
                  <th className="px-2 py-2 text-center">C. Salud</th>
                  <th className="px-2 py-2 text-center">Carabineros</th>
                  <th className="px-3 py-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pclr13 dark:divide-pdclr13">
                {historicoFiltradoYOrdenado.map(l => {
                  const yaIncluido = clavesEnCampamentoActual.has(claveLugar(l))
                  return (
                    <tr key={`${l.id}-${claveLugar(l)}`} className="hover:bg-pclr2/60 dark:hover:bg-pdclr2/60 transition">
                      <td className="px-3 py-2 whitespace-nowrap text-pclr7 dark:text-pdclr7">
                        {l.fecha_cotizacion ? formatearFechaDDMMYYYY(l.fecha_cotizacion) : '—'}
                      </td>
                      <td className="px-3 py-2 font-semibold text-pclr4 dark:text-pdclr4 whitespace-nowrap">
                        {l.nombre_lugar}
                      </td>
                      <td className="px-3 py-2 text-pclr7 dark:text-pdclr7 whitespace-nowrap">
                        {l.comuna_region || '—'}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap font-medium text-pclr4 dark:text-pdclr4">
                        ${(l.valor_unitario_clp || 0).toLocaleString('es-CL')}{' '}
                        <span className="text-pclr7 dark:text-pdclr7 font-normal">
                          {l.modalidad_cobro === 'por_persona_dia' ? '/p/d' : 'global'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-pclr7 dark:text-pdclr7 whitespace-nowrap">
                        {l.contacto_nombre || '—'}
                      </td>
                      <td className="px-3 py-2 text-pclr7 dark:text-pdclr7 whitespace-nowrap">
                        {l.telefono || '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {l.tiene_agua_potable ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {tieneBanos(l) ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {tieneLetrinas(l) ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {l.tiene_luz_electrica ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {l.tiene_duchas ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {l.tiene_agua_caliente ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {l.permite_fogatas ? <span className="text-emerald-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {l.es_uso_exclusivo ? <span className="text-purple-600 font-bold">✓</span> : '—'}
                      </td>
                      <td className="px-2 py-2 text-center whitespace-nowrap text-pclr7 dark:text-pdclr7">
                        {l.cercania_posta_km !== undefined ? `${l.cercania_posta_km} km` : '—'}
                      </td>
                      <td className="px-2 py-2 text-center whitespace-nowrap text-pclr7 dark:text-pdclr7">
                        {l.cercania_carabineros_km !== undefined ? `${l.cercania_carabineros_km} km` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {yaIncluido ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold text-[0.9em]">
                              ✓ En este campamento
                            </span>
                          ) : puedeCrearCotizacion ? (
                            <button
                              type="button"
                              onClick={() => incluirDesdeHistorico(l)}
                              className="px-2.5 py-1 rounded-lg bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 font-semibold text-[0.9em] transition shadow-2xs"
                            >
                              + Incluir
                            </button>
                          ) : (
                            <span className="text-pclr7 dark:text-pdclr7">—</span>
                          )}

                          {puedeGestionarCotizacion(l) && (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirEditarHistorico(l)}
                                className="p-1 hover:bg-pclr3 dark:hover:bg-pdclr3 rounded text-pclr7 dark:text-pdclr7 transition"
                                title="Editar lugar histórico"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                onClick={() => eliminarHistorico(l)}
                                className="p-1 hover:bg-red-50 dark:hover:bg-red-950/30 rounded text-red-500 transition"
                                title="Eliminar del histórico"
                              >
                                🗑️
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {historicoFiltradoYOrdenado.length === 0 && (
                  <tr>
                    <td colSpan={17} className="px-4 py-6 text-center text-pclr7 dark:text-pdclr7">
                      No se encontraron lugares que coincidan con "{filtroHistorico}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Edición de Terreno */}
      {editandoLugar && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl w-full max-w-xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-pclr13 dark:border-pdclr13 flex justify-between items-center bg-pclr2 dark:bg-pdclr2 shrink-0">
              <h3 className="font-bold text-[1.2em] text-pclr4 dark:text-pdclr4">
                {editandoDesdeHistorico || cotizaciones.some(c => c.id === editandoLugar.id)
                  ? 'Editar Terreno'
                  : 'Nueva Cotización de Terreno'}
              </h3>
              <button
                onClick={() => {
                  setEditandoLugar(null)
                  setEditandoDesdeHistorico(false)
                }}
                className="text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4"
              >
                ✕
              </button>
            </div>

            <form onSubmit={guardarLugar} className="p-2 space-y-2 overflow-y-auto">
              <div>
                <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                  Nombre del Recinto / Fundo / Camping
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Camping Los Coigües, Fundo Pellines"
                  value={editandoLugar.nombre_lugar}
                  onChange={e => setEditandoLugar({ ...editandoLugar, nombre_lugar: e.target.value })}
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.95em]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Comuna y Región
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Coñaripe, Panguipulli, Región de Los Ríos"
                    value={editandoLugar.comuna_region}
                    onChange={e => setEditandoLugar({ ...editandoLugar, comuna_region: e.target.value })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.95em]"
                  />
                </div>
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Fecha de Cotización
                  </label>
                  <input
                    type="date"
                    required
                    value={editandoLugar.fecha_cotizacion || hoyISO()}
                    onChange={e => setEditandoLugar({ ...editandoLugar, fecha_cotizacion: e.target.value })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.95em]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Modalidad de Cobro
                  </label>
                  <select
                    value={editandoLugar.modalidad_cobro}
                    onChange={e => setEditandoLugar({ ...editandoLugar, modalidad_cobro: e.target.value as any })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  >
                    <option value="por_persona_dia">Por persona por día</option>
                    <option value="global_fijo">Tarifa global cerrada</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    {editandoLugar.modalidad_cobro === 'por_persona_dia' ? 'Tarifa ($ / pers / día)' : 'Monto Global ($)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editandoLugar.valor_unitario_clp}
                    onChange={e => setEditandoLugar({ ...editandoLugar, valor_unitario_clp: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.95em] font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Contacto / Administrador
                  </label>
                  <input
                    type="text"
                    value={editandoLugar.contacto_nombre || ''}
                    onChange={e => setEditandoLugar({ ...editandoLugar, contacto_nombre: e.target.value })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  />
                </div>
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    placeholder="+56 9 8765 4321"
                    value={editandoLugar.telefono || ''}
                    onChange={e => setEditandoLugar({ ...editandoLugar, telefono: aplicarMascaraTelefono(e.target.value) })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Sitio Web <span className="text-[0.85em] text-pclr7 dark:text-pdclr7 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://www.ejemplo.cl"
                    value={editandoLugar.sitio_web || ''}
                    onChange={e => setEditandoLugar({ ...editandoLugar, sitio_web: e.target.value })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  />
                </div>
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Redes Sociales <span className="text-[0.85em] text-pclr7 dark:text-pdclr7 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: @campingloscoigues o URL Instagram"
                    value={editandoLugar.redes_sociales || ''}
                    onChange={e => setEditandoLugar({ ...editandoLugar, redes_sociales: e.target.value })}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Distancia a Centro de Salud (km) <span className="text-[0.85em] text-pclr7 dark:text-pdclr7 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder="Ej: 5"
                    value={editandoLugar.cercania_posta_km ?? ''}
                    onChange={e =>
                      setEditandoLugar({
                        ...editandoLugar,
                        cercania_posta_km: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
                      })
                    }
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  />
                </div>
                <div>
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4 mb-1">
                    Distancia a Retén de Carabineros (km) <span className="text-[0.85em] text-pclr7 dark:text-pdclr7 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder="Ej: 8"
                    value={editandoLugar.cercania_carabineros_km ?? ''}
                    onChange={e =>
                      setEditandoLugar({
                        ...editandoLugar,
                        cercania_carabineros_km: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
                      })
                    }
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 text-[0.9em]"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={editandoLugar.tiene_agua_potable}
                      onChange={e => setEditandoLugar({ ...editandoLugar, tiene_agua_potable: e.target.checked })}
                      className="rounded text-[#001558]"
                    />
                    <span>Agua Potable</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={tieneBanos(editandoLugar)}
                      onChange={e =>
                        setEditandoLugar({
                          ...editandoLugar,
                          tiene_banos: e.target.checked,
                          tiene_banos_letrinas: e.target.checked || tieneLetrinas(editandoLugar)
                        })
                      }
                      className="rounded text-[#001558]"
                    />
                    <span>Tiene Baños</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={tieneLetrinas(editandoLugar)}
                      onChange={e =>
                        setEditandoLugar({
                          ...editandoLugar,
                          tiene_letrinas: e.target.checked,
                          tiene_banos_letrinas: tieneBanos(editandoLugar) || e.target.checked
                        })
                      }
                      className="rounded text-[#001558]"
                    />
                    <span>Tiene Letrinas</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={editandoLugar.tiene_luz_electrica}
                      onChange={e => setEditandoLugar({ ...editandoLugar, tiene_luz_electrica: e.target.checked })}
                      className="rounded text-[#001558]"
                    />
                    <span>Electricidad</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={!!editandoLugar.tiene_duchas}
                      onChange={e => setEditandoLugar({ ...editandoLugar, tiene_duchas: e.target.checked })}
                      className="rounded text-[#001558]"
                    />
                    <span>Duchas</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={!!editandoLugar.tiene_agua_caliente}
                      onChange={e => setEditandoLugar({ ...editandoLugar, tiene_agua_caliente: e.target.checked })}
                      className="rounded text-[#001558]"
                    />
                    <span>Agua Caliente</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                    <input
                      type="checkbox"
                      checked={!!editandoLugar.permite_fogatas}
                      onChange={e => setEditandoLugar({ ...editandoLugar, permite_fogatas: e.target.checked })}
                      className="rounded text-[#001558]"
                    />
                    <span>Permite Fogatas</span>
                  </label>
                </div>

                <div className="pt-1 border-t border-pclr13 dark:border-pdclr13">
                  <label className="flex items-start gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4 pt-2">
                    <input
                      type="checkbox"
                      checked={!!editandoLugar.es_uso_exclusivo}
                      onChange={e => setEditandoLugar({ ...editandoLugar, es_uso_exclusivo: e.target.checked })}
                      className="rounded text-[#001558] mt-0.5"
                    />
                    <span className="flex flex-col">
                      <span className="font-medium">Es de uso Exclusivo</span>
                      <span className="text-[0.85em] text-pclr7 dark:text-pdclr7">
                        Marque esta opción si en el lugar sólo se encontrará nuestro grupo.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              {/* Fotos del lugar (opcional) */}
              <div className="space-y-2 pt-2 border-t border-pclr13 dark:border-pdclr13">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[0.9em] font-medium text-pclr4 dark:text-pdclr4">
                    Fotos del Lugar <span className="text-[0.85em] text-pclr7 dark:text-pdclr7 font-normal">(opcional)</span>
                  </label>
                  <label className="px-3 py-1.5 rounded-lg border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2 hover:bg-pclr3 dark:hover:bg-pdclr3 text-[0.85em] font-semibold text-pclr4 dark:text-pdclr4 cursor-pointer transition">
                    <span>📷 Agregar fotos</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleAdjuntarFotos}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[0.8em] text-pclr7 dark:text-pdclr7">
                  Sube fotografías del recinto, zona de carpas, baños o accesos (máx. 10 MB por foto).
                </p>

                {editandoLugar.fotos && editandoLugar.fotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                    {editandoLugar.fotos.map(foto => (
                      <div
                        key={foto.id}
                        className="relative group aspect-square rounded-lg overflow-hidden border border-pclr13 dark:border-pdclr13 bg-pclr2 dark:bg-pdclr2"
                      >
                        <button
                          type="button"
                          onClick={() => handleAbrirFoto(foto)}
                          className="w-full h-full block"
                          title={`Ver ${foto.nombre}`}
                        >
                          <img
                            src={foto.data_url || fotosCache[foto.id] || ''}
                            alt={foto.nombre}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarFoto(foto.id)}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600 text-white text-[0.8em] flex items-center justify-center transition"
                          title="Quitar foto"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-pclr13 dark:border-pdclr13">
                <button
                  type="button"
                  onClick={() => {
                    setEditandoLugar(null)
                    setEditandoDesdeHistorico(false)
                  }}
                  className="px-4 py-2 border border-pclr13 dark:border-pdclr13 rounded-lg text-pclr4 dark:text-pdclr4 text-[0.9em]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 font-medium rounded-lg text-[0.9em] shadow-sm transition"
                >
                  Guardar Terreno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

