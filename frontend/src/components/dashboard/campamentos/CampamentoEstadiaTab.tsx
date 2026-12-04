'use client'

import React, { useState } from 'react'
import type { CotizacionLugarItem, FotoCotizacionLugar } from '@/types/campamento-preparacion'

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

  const handleAdjuntarFotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!editandoLugar || files.length === 0) return

    const MAX_BYTES = 10 * 1024 * 1024 // 10 MB por imagen
    const nuevasFotos: FotoCotizacionLugar[] = []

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
      nuevasFotos.push({
        id: `foto-lug-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        nombre: file.name,
        tipo_mime: file.type || 'image/jpeg',
        tamano_bytes: file.size,
        data_url: dataUrl,
        fecha_subida: new Date().toISOString()
      })
    }

    if (nuevasFotos.length > 0) {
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

  const handleAbrirFoto = (foto: FotoCotizacionLugar) => {
    try {
      const [header, base64] = foto.data_url.split(',')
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

  const guardarLugar = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editandoLugar) return

    const index = cotizaciones.findIndex(l => l.id === editandoLugar.id)
    if (index >= 0) {
      if (!puedeGestionarCotizacion(cotizaciones[index])) return
    } else if (!puedeCrearCotizacion) {
      return
    }

    // Calcular monto total estimado
    let montoTotal = editandoLugar.valor_unitario_clp
    if (editandoLugar.modalidad_cobro === 'por_persona_dia') {
      montoTotal = totalAsistentes * Math.max(1, diasTotales) * editandoLugar.valor_unitario_clp
    }

    const lugarListo: CotizacionLugarItem =
      index >= 0
        ? {
            ...editandoLugar,
            adjudicada: readOnly ? cotizaciones[index].adjudicada : editandoLugar.adjudicada,
            monto_total_calculado_clp: montoTotal
          }
        : {
            ...editandoLugar,
            creado_por_id: editandoLugar.creado_por_id || currentUserId,
            creado_por_nombre: editandoLugar.creado_por_nombre || currentUserNombre,
            adjudicada: readOnly ? false : editandoLugar.adjudicada,
            monto_total_calculado_clp: montoTotal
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
  }

  const eliminarLugar = (id: string) => {
    const objetivo = cotizaciones.find(l => l.id === id)
    if (!objetivo || !puedeGestionarCotizacion(objetivo)) return
    if (confirm('¿Eliminar esta cotización de terreno?')) {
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
            onClick={() =>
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
                tiene_luz_electrica: false,
                es_uso_exclusivo: false,
                cercania_posta_km: 5,
                fotos: [],
                redes_sociales: '',
                sitio_web: '',
                creado_por_id: currentUserId,
                creado_por_nombre: currentUserNombre,
                adjudicada: !readOnly && cotizaciones.length === 0
              })
            }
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
                          onClick={() => setEditandoLugar({ ...l, fotos: [...(l.fotos || [])] })}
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
                    <span className={`px-2 py-0.5 rounded-full ${l.tiene_banos_letrinas ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-red-100 text-red-700'}`}>
                      {l.tiene_banos_letrinas ? '🚻 Baños / Letrinas' : '⚠️ Sin Baños'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full ${l.tiene_luz_electrica ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' : 'bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7'}`}>
                      {l.tiene_luz_electrica ? '⚡ Luz Eléctrica' : 'Sin Luz (Rústico)'}
                    </span>
                    {l.es_uso_exclusivo && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold">
                        🔒 Uso Exclusivo
                      </span>
                    )}
                    {l.cercania_posta_km !== undefined && (
                      <span className="px-2 py-0.5 rounded-full bg-pclr3 dark:bg-pdclr3 text-pclr7 dark:text-pdclr7">
                        🏥 Posta a {l.cercania_posta_km} km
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
                              src={foto.data_url}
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

      {/* Modal de Edición de Terreno */}
      {editandoLugar && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl w-full max-w-xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-pclr13 dark:border-pdclr13 flex justify-between items-center bg-pclr2 dark:bg-pdclr2 shrink-0">
              <h3 className="font-bold text-[1.2em] text-pclr4 dark:text-pdclr4">
                {cotizaciones.some(c => c.id === editandoLugar.id) ? 'Editar Terreno' : 'Nueva Cotización de Terreno'}
              </h3>
              <button onClick={() => setEditandoLugar(null)} className="text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4">
                ✕
              </button>
            </div>

            <form onSubmit={guardarLugar} className="p-6 space-y-4 overflow-y-auto">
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

              <div>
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

              <div className="pt-2 flex flex-col gap-2">
                <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                  <input
                    type="checkbox"
                    checked={editandoLugar.tiene_agua_potable}
                    onChange={e => setEditandoLugar({ ...editandoLugar, tiene_agua_potable: e.target.checked })}
                    className="rounded text-[#001558]"
                  />
                  <span>Tiene agua potable certificada</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                  <input
                    type="checkbox"
                    checked={editandoLugar.tiene_banos_letrinas}
                    onChange={e => setEditandoLugar({ ...editandoLugar, tiene_banos_letrinas: e.target.checked })}
                    className="rounded text-[#001558]"
                  />
                  <span>Tiene baños o letrinas habilitadas</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
                  <input
                    type="checkbox"
                    checked={editandoLugar.tiene_luz_electrica}
                    onChange={e => setEditandoLugar({ ...editandoLugar, tiene_luz_electrica: e.target.checked })}
                    className="rounded text-[#001558]"
                  />
                  <span>Tiene electricidad o generador</span>
                </label>
                <div className="pt-1">
                  <label className="flex items-start gap-2 cursor-pointer text-[0.9em] text-pclr4 dark:text-pdclr4">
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
                            src={foto.data_url}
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
                  onClick={() => setEditandoLugar(null)}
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

