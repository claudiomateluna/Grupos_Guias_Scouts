'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { formatearFechaDDMMYYYY } from '@/utils/campamento-presupuesto-global'
import {
  useCampamentosContext,
  FALLBACK_JEFATURAS
} from '@/contexts/CampamentosContext'
import { useDashboardContext } from '@/contexts/DashboardContext'

export function CampamentosShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { perfil } = useDashboardContext()
  const {
    campamentos,
    setSelectedCampId,
    campamentoActivo,
    guardadoStatus,
    loadingCampamentos,
    esAdmin,
    esDirectivo,
    puedeVerTodasLasPestanas,
    jefaturasDisponibles,
    cargarJefaturasSiNecesario,
    handleEliminarCampamento,
    crearNuevoCampamento
  } = useCampamentosContext()

  // Estado para el modal de Nuevo Campamento
  const [modalNuevoCampAbierto, setModalNuevoCampAbierto] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [nuevoTipo, setNuevoTipo] = useState<'verano' | 'primavera' | 'invierno' | 'salida_corta'>('verano')
  const [nuevoLugar, setNuevoLugar] = useState('')
  const [nuevoFechaInicio, setNuevoFechaInicio] = useState(() => new Date().toISOString().split('T')[0])
  const [nuevoFechaFin, setNuevoFechaFin] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 3)
    return d.toISOString().split('T')[0]
  })
  const [nuevoNnj, setNuevoNnj] = useState(35)
  const [nuevoJefatura, setNuevoJefatura] = useState(6)
  const [nuevoApoderados, setNuevoApoderados] = useState(3)
  const [nuevoResponsableId, setNuevoResponsableId] = useState<string>('')
  const [nuevoResponsableNombre, setNuevoResponsableNombre] = useState<string>('')
  const [nuevoResponsableRol, setNuevoResponsableRol] = useState<'Dirigente' | 'Guiadora'>('Dirigente')
  const [crearRecaudacionTesoreria, setCrearRecaudacionTesoreria] = useState(true)

  // Asegurar que usuarios sin acceso completo (ej: NNJ) siempre se mantengan en /presupuesto
  useEffect(() => {
    if (!puedeVerTodasLasPestanas && pathname !== '/panel/campamentos/presupuesto' && pathname !== '/panel/campamentos') {
      router.replace('/panel/campamentos/presupuesto')
    }
  }, [puedeVerTodasLasPestanas, pathname, router])

  const diasInferidos = useMemo(() => {
    if (!nuevoFechaInicio || !nuevoFechaFin) return 1
    const ini = new Date(nuevoFechaInicio)
    const fin = new Date(nuevoFechaFin)
    const diffMs = fin.getTime() - ini.getTime()
    const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1
    return diffDias > 0 ? diffDias : 1
  }, [nuevoFechaInicio, nuevoFechaFin])

  const abrirModalNuevoCampamento = async () => {
    const hoy = new Date()
    const fin = new Date()
    fin.setDate(hoy.getDate() + 3)

    setNuevoNombre('')
    setNuevoTipo('verano')
    setNuevoLugar('')
    setNuevoFechaInicio(hoy.toISOString().split('T')[0])
    setNuevoFechaFin(fin.toISOString().split('T')[0])
    setNuevoNnj(35)
    setNuevoJefatura(6)
    setNuevoApoderados(3)
    setModalNuevoCampAbierto(true)

    const lista = await cargarJefaturasSiNecesario()
    const disponibles = lista.length > 0 ? lista : FALLBACK_JEFATURAS
    const miPerfil = perfil ? disponibles.find(j => j.id === perfil.id) : undefined
    const predeterminado = miPerfil || disponibles[0]
    if (predeterminado) {
      setNuevoResponsableId(predeterminado.id)
      setNuevoResponsableNombre(predeterminado.nombre_completo)
      setNuevoResponsableRol(predeterminado.rol_nombre)
    } else {
      setNuevoResponsableId('')
      setNuevoResponsableNombre('')
      setNuevoResponsableRol('Dirigente')
    }
  }

  const handleConfirmarNuevoCampamento = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nuevoNombre.trim()) return

    await crearNuevoCampamento({
      nombre: nuevoNombre,
      tipo_campamento: nuevoTipo,
      lugar_nombre: nuevoLugar,
      fecha_inicio: nuevoFechaInicio,
      fecha_fin: nuevoFechaFin,
      dias_totales: diasInferidos,
      responsable_id: nuevoResponsableId || undefined,
      responsable_nombre: nuevoResponsableNombre || 'Sin asignar',
      responsable_rol: nuevoResponsableRol,
      asistentes_nnj: nuevoNnj,
      asistentes_jefatura: nuevoJefatura,
      asistentes_apoderados: nuevoApoderados,
      crear_recaudacion_tesoreria: crearRecaudacionTesoreria
    })
    setModalNuevoCampAbierto(false)
  }

  const navTabs = [
    {
      href: '/panel/campamentos/presupuesto',
      icon: '📊',
      label: 'Presupuesto'
    },
    {
      href: '/panel/campamentos/alimentacion',
      icon: '🍲',
      label: 'Alimentación'
    },
    {
      href: '/panel/campamentos/transporte',
      icon: '🚌',
      label: `Transporte (${campamentoActivo?.cotizaciones_bus?.length || 0})`
    },
    {
      href: '/panel/campamentos/lugar',
      icon: '🏕️',
      label: `Lugar (${campamentoActivo?.cotizaciones_lugar?.length || 0})`
    },
    {
      href: '/panel/campamentos/cronogramas',
      icon: '🎯',
      label: 'Cronogramas'
    }
  ]

  return (
    <div className="space-y-2 text-[1em] animate-in fade-in duration-500 w-full min-w-0 max-w-full">
      {/* Barra de Encabezado Superior del Módulo */}
      <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-2xl p-2 sm:p-4 shadow-sm space-y-4 w-full min-w-0 max-w-full overflow-hidden">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏕️</span>
          <h2 className="text-2xl font-black font-display uppercase tracking-tight text-pclr4 dark:text-pdclr4">
            Preparación de Campamentos
          </h2>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 min-w-0">
          <div className="space-y-1 min-w-0 max-w-xl">
            <p className="text-[0.9em] text-pclr7 dark:text-pdclr7 font-medium">
              {esDirectivo
                ? 'Gestión centralizada de presupuestos, menús específicos, cotizaciones de buses con inspección técnica y terrenos.'
                : 'Resumen oficial de costos, cuota por participante y división presupuestaria del campamento.'}
            </p>
          </div>

          {/* Selector de Campamento y Acciones */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto shrink-0">
            {guardadoStatus && (
              <span className="self-start sm:self-auto text-[0.85em] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 shrink-0">
                {guardadoStatus}
              </span>
            )}

            {/* Listado / Selector de Campamentos */}
            {campamentos.length > 0 && campamentoActivo && (
              <select
                value={campamentoActivo.id}
                onChange={e => setSelectedCampId(e.target.value)}
                className="w-full sm:w-auto sm:max-w-[240px] md:max-w-[280px] lg:max-w-[340px] truncate px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-xl bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold text-[1em] shrink-0"
                title={campamentoActivo.nombre}
              >
                {campamentos.map(c => (
                  <option key={c.id} value={c.id} className="truncate">
                    {c.nombre} ({c.dias_totales} {c.dias_totales === 1 ? 'día' : 'días'})
                  </option>
                ))}
              </select>
            )}

            {/* Botones de Acción */}
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              {esAdmin && campamentoActivo && (
                <button
                  type="button"
                  onClick={() => handleEliminarCampamento(campamentoActivo.id)}
                  title="Eliminar este campamento (Exclusivo Administrador)"
                  className="px-3 py-2 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl text-[0.9em] font-semibold transition flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>🗑️</span>
                  <span>Eliminar</span>
                </button>
              )}

              {esDirectivo && (
                <button
                  onClick={abrirModalNuevoCampamento}
                  className="flex-1 sm:flex-initial px-4 py-2 bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 font-bold rounded-xl text-[0.95em] shadow-sm transition flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>➕</span> Nuevo Campamento
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pestañas de Navegación con Sub-rutas Reales */}
        {campamentoActivo && (
          puedeVerTodasLasPestanas ? (
            <nav className="flex border-b border-pclr13 dark:border-pdclr13 pt-2 gap-2 overflow-x-auto max-w-full">
              {navTabs.map(tab => {
                const isActive = pathname === tab.href
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`pb-2 px-3 font-semibold text-[1em] border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                      isActive
                        ? 'border-clr4 text-clr4 dark:border-dclr4 dark:text-dclr4'
                        : 'border-transparent text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4'
                    }`}
                  >
                    <span>{tab.icon}</span> {tab.label}
                  </Link>
                )
              })}
            </nav>
          ) : (
            <div className="flex border-b border-pclr13 dark:border-pdclr13 pt-2 gap-2 overflow-x-auto max-w-full">
              <div className="pb-3 px-4 font-bold text-[1em] border-b-2 border-clr4 text-clr4 dark:border-dclr4 dark:text-dclr4 dark:border-pdclr4 dark:text-pdclr4 flex items-center gap-2">
                <span>📊</span> División de Costos y Cuota
              </div>
            </div>
          )
        )}
      </div>

      {/* Estado de carga o vacío */}
      {loadingCampamentos ? (
        <div className="p-12 text-center font-body text-pclr7 dark:text-pdclr7 italic tracking-widest uppercase text-[0.8em]">
          Cargando campamentos...
        </div>
      ) : !campamentoActivo ? (
        <div className="bg-pclr1 dark:bg-pdclr1 border border-dashed border-pclr13 dark:border-pdclr13 rounded-2xl p-10 sm:p-14 text-center space-y-2 shadow-xs">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-950/30 text-[#001558] rounded-full flex items-center justify-center text-3xl mx-auto shadow-inner">
            🏕️
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl font-black font-display uppercase tracking-tight text-pclr4 dark:text-pdclr4">
              {esDirectivo ? 'No hay campamentos registrados aún' : 'No hay campamentos publicados aún'}
            </h3>
            <p className="text-[0.9em] text-pclr7 dark:text-pdclr7 max-w-md mx-auto">
              {esDirectivo
                ? 'Comienza planificando un nuevo campamento desde cero. Podrás gestionar presupuesto global, menús por día, cotizaciones de buses e inspección técnica, terreno y cronogramas.'
                : 'Aún no se han publicado costos o planificación de campamentos para este período por parte de dirigentes y guiadoras.'}
            </p>
          </div>
          {esDirectivo && (
            <button
              type="button"
              onClick={abrirModalNuevoCampamento}
              className="px-5 py-2.5 bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 font-bold rounded-xl text-[0.95em] shadow-sm transition inline-flex items-center gap-2"
            >
              <span>➕</span> Planificar Primer Campamento
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Tarjeta de Resumen General del Campamento Activo */}
          <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-[1rem] p-2 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-[0.95em] w-full min-w-0 max-w-full">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-extrabold text-pclr4 dark:text-pdclr4 flex items-center gap-1.5">
                <span>📍</span> {campamentoActivo.lugar_nombre || 'Lugar por definir'}
              </span>
              <span className="text-pclr7 dark:text-pdclr7 hidden sm:inline">•</span>
              <span className="text-pclr7 dark:text-pdclr7 flex items-center gap-1.5">
                <span>📅</span> {formatearFechaDDMMYYYY(campamentoActivo.fecha_inicio)} al {formatearFechaDDMMYYYY(campamentoActivo.fecha_fin)} ({campamentoActivo.dias_totales} {campamentoActivo.dias_totales === 1 ? 'día' : 'días'})
              </span>
            </div>

            {/* Badge del Responsable de Campamento */}
            <div className="flex items-center gap-2.5 bg-pclr2 dark:bg-pdclr2/80 px-3.5 py-1.5 rounded-xl border border-pclr13 dark:border-pdclr13">
              <span className="text-xl">👤</span>
              <div className="leading-tight">
                <span className="block text-[0.8em] uppercase font-bold text-pclr7 dark:text-pdclr7">
                  Responsable de Campamento
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-bold text-pclr4 dark:text-pdclr4 text-[1.05em]">
                    {campamentoActivo.responsable_nombre || 'Sin asignar'}
                  </span>
                  {campamentoActivo.responsable_rol && (
                    <span className="text-[0.8em] px-2 py-0.5 rounded-full font-semibold bg-red-100 dark:bg-red-950/60 text-[#001558] dark:text-red-400 border border-red-200 dark:border-red-900/60">
                      {campamentoActivo.responsable_rol}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Contenido de la sub-ruta activa */}
          {children}
        </>
      )}

      {/* MODAL: Planificar Nuevo Campamento en Blanco (exclusivo directivos) */}
      {esDirectivo && modalNuevoCampAbierto && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-2 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-pclr1 dark:bg-pdclr1 border border-pclr13 dark:border-pdclr13 rounded-[1rem] max-w-lg w-full max-h-[92vh] overflow-y-auto p-3 shadow-2xl space-y-2">
            <div className="flex items-center justify-between border-b border-pclr13 dark:border-pdclr13 pb-1">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🏕️</span>
                <h3 className="text-lg font-bold font-display text-pclr4 dark:text-pdclr4">
                  Planificar Nuevo Campamento
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalNuevoCampAbierto(false)}
                className="text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmarNuevoCampamento} className="space-y-2 text-[1em]">
              <div>
                <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1">
                  Nombre del Campamento *
                </label>
                <input
                  type="text"
                  required
                  value={nuevoNombre}
                  onChange={e => setNuevoNombre(e.target.value)}
                  placeholder="Ej: Campamento de Verano 2026 - Lago Ranco"
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-xl bg-pclr3 dark:bg-pdclr3 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1">
                  Responsable de Campamento *
                </label>
                <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 mb-1.5">
                  Encargado de que todo el campamento salga correctamente en sus tiempos y formas planificados (rol Dirigente o Guiadora).
                </p>
                <select
                  required
                  value={nuevoResponsableId}
                  onChange={e => {
                    const selId = e.target.value
                    setNuevoResponsableId(selId)
                    const lista = jefaturasDisponibles.length > 0 ? jefaturasDisponibles : FALLBACK_JEFATURAS
                    const found = lista.find(j => j.id === selId)
                    if (found) {
                      setNuevoResponsableNombre(found.nombre_completo)
                      setNuevoResponsableRol(found.rol_nombre)
                    }
                  }}
                  className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-xl bg-pclr3 dark:bg-pdclr3 font-semibold text-[1em]"
                >
                  <option value="" disabled>-- Selecciona un Dirigente o Guiadora --</option>
                  {(jefaturasDisponibles.length > 0 ? jefaturasDisponibles : FALLBACK_JEFATURAS).map(j => (
                    <option key={j.id} value={j.id}>
                      {j.nombre_completo} ({j.rol_nombre})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1">
                    Tipo de Campamento
                  </label>
                  <select
                    value={nuevoTipo}
                    onChange={e => setNuevoTipo(e.target.value as any)}
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-xl bg-pclr3 dark:bg-pdclr3"
                  >
                    <option value="verano">☀️ Verano</option>
                    <option value="primavera">🌸 Primavera</option>
                    <option value="invierno">❄️ Invierno</option>
                    <option value="salida_corta">⛺ Salida Corta</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1">
                    Lugar / Destino Tentativo
                  </label>
                  <input
                    type="text"
                    value={nuevoLugar}
                    onChange={e => setNuevoLugar(e.target.value)}
                    placeholder="Ej: Camping Los Notros, Ranco"
                    className="w-full px-3 py-2 border border-pclr13 dark:border-pdclr13 rounded-xl bg-pclr3 dark:bg-pdclr3"
                  />
                </div>
              </div>

              <div className="p-2 rounded-xl bg-pclr2 dark:bg-pdclr2 border border-pclr13 dark:border-pdclr13 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1">
                      Fecha de Inicio *
                    </label>
                    <input
                      type="date"
                      required
                      value={nuevoFechaInicio}
                      onChange={e => setNuevoFechaInicio(e.target.value)}
                      className="w-full px-3 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1">
                      Fecha de Término *
                    </label>
                    <input
                      type="date"
                      required
                      min={nuevoFechaInicio}
                      value={nuevoFechaFin}
                      onChange={e => setNuevoFechaFin(e.target.value)}
                      className="w-full px-3 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <span className="text-[0.85em] font-semibold text-emerald-800 dark:text-emerald-200">
                    Duración calculada:
                  </span>
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-300 text-[1.05em]">
                    📅 {diasInferidos} {diasInferidos === 1 ? 'Día' : 'Días de Campamento'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-pclr4 dark:text-pdclr4 mb-1.5">
                  Asistencia Estimada (Comensales)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block mb-0.5">NNJ</span>
                    <input
                      type="number"
                      min="0"
                      value={nuevoNnj}
                      onChange={e => setNuevoNnj(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 font-bold"
                    />
                  </div>
                  <div>
                    <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block mb-0.5">Dirigentes / Guiadoras</span>
                    <input
                      type="number"
                      min="0"
                      value={nuevoJefatura}
                      onChange={e => setNuevoJefatura(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 font-bold"
                    />
                  </div>
                  <div>
                    <span className="text-[0.8em] text-pclr7 dark:text-pdclr7 block mb-0.5">Apoderados</span>
                    <input
                      type="number"
                      min="0"
                      value={nuevoApoderados}
                      onChange={e => setNuevoApoderados(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 border border-pclr13 dark:border-pdclr13 rounded-lg bg-pclr3 dark:bg-pdclr3 font-bold"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={crearRecaudacionTesoreria}
                  onChange={e => setCrearRecaudacionTesoreria(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-[#001558] focus:ring-[#001558]"
                />
                <span className="text-[0.85em] leading-snug">
                  <strong className="block text-pclr4 dark:text-pdclr4">Crear recaudación asociada en Tesorería</strong>
                  <span className="text-pclr7 dark:text-pdclr7">
                    Permite recibir comprobantes de pago y sincronizar los descuentos individuales con la pestaña Recaudaciones.
                  </span>
                </span>
              </label>

              <p className="text-[0.8em] text-pclr7 dark:text-pdclr7 italic">
                ℹ️ Toda la información (presupuesto, cotizaciones de buses, terrenos, momentos grupales y menú) se creará en blanco lista para planificar desde cero.
              </p>

              <div className="flex justify-end gap-2 pt-3 border-t border-pclr13 dark:border-pdclr13">
                <button
                  type="button"
                  onClick={() => setModalNuevoCampAbierto(false)}
                  className="px-4 py-2 text-pclr7 dark:text-pdclr7 hover:text-pclr4 dark:hover:text-pdclr4 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-clr4 dark:bg-dclr4 text-white hover:brightness-110 font-bold rounded-xl shadow-sm transition"
                >
                  Comenzar Planificación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
