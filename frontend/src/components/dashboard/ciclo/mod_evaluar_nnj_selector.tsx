'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil, CicloPropuesta, CicloUnidad } from '@/types'
import { getErrorMessage } from '@/lib/error-utils'

interface DashModEvaluarNNJSelectorProps {
  isOpen: boolean
  onClose: () => void
  propuesta: CicloPropuesta
  perfil: Perfil
  cicloActivo?: CicloUnidad | null
  onSelectNNJ: (nnj: Perfil, listaAsistentes: Perfil[]) => void
  onAbrirAsistencia?: () => void
}

export default function DashModEvaluarNNJSelector({
  isOpen,
  onClose,
  propuesta,
  perfil,
  onSelectNNJ,
  onAbrirAsistencia,
}: DashModEvaluarNNJSelectorProps) {
  const [asistentes, setAsistentes] = useState<Perfil[]>([])
  const [evaluadosIds, setEvaluadosIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')

  const fetchAsistentesYEvaluaciones = useCallback(async () => {
    if (!propuesta?.id) return
    setLoading(true)
    try {
      // 1. Obtener NNJ con asistencia confirmada a esta actividad
      const { data: asistenciasData, error: aError } = await supabase
        .from('asistencia_actividades')
        .select(`
          perfil_id,
          perfil:perfiles (
            id,
            nombres,
            apellidos,
            rut,
            unidad_id,
            progresion_etapa_id,
            fecha_nacimiento,
            unidades (id, nombre)
          )
        `)
        .eq('propuesta_id', propuesta.id)
        .eq('asistio', true)

      if (aError) throw aError

      const list: Perfil[] = (asistenciasData || [])
        .map((row) => (row as Record<string, unknown>).perfil as unknown as Perfil)
        .filter(Boolean)
        .sort((a, b) => a.apellidos.localeCompare(b.apellidos, 'es'))

      setAsistentes(list)

      // 2. Obtener los IDs de NNJ que ya fueron evaluados en esta actividad por este evaluador
      const { data: evalsData, error: eError } = await supabase
        .from('evaluacion_objetivos')
        .select('perfil_id')
        .eq('propuesta_id', propuesta.id)
        .eq('evaluador_id', perfil.id)

      if (eError) throw eError

      const evalSet = new Set((evalsData || []).map((e) => e.perfil_id))
      setEvaluadosIds(evalSet)
    } catch (err: unknown) {
      console.error('Error al cargar asistentes y evaluaciones:', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [propuesta?.id, perfil.id])

  useEffect(() => {
    if (isOpen && propuesta?.id) {
      fetchAsistentesYEvaluaciones()
    }
  }, [isOpen, propuesta?.id, fetchAsistentesYEvaluaciones])

  const asistentesFiltrados = useMemo(() => {
    if (!busqueda.trim()) return asistentes
    const q = busqueda.toLowerCase().trim()
    return asistentes.filter(
      (a) =>
        a.nombres.toLowerCase().includes(q) ||
        a.apellidos.toLowerCase().includes(q)
    )
  }, [asistentes, busqueda])

  const evaluadosCount = useMemo(() => {
    return asistentes.filter((a) => evaluadosIds.has(a.id)).length
  }, [asistentes, evaluadosIds])

  const porcentajeProgreso = asistentes.length > 0 
    ? Math.round((evaluadosCount / asistentes.length) * 100) 
    : 0

  const handleComenzarEvaluacion = () => {
    // Buscar el primer NNJ pendiente, o el primero de la lista
    const primerPendiente = asistentes.find((a) => !evaluadosIds.has(a.id)) || asistentes[0]
    if (primerPendiente) {
      onSelectNNJ(primerPendiente, asistentes)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 bg-pclr2/80 dark:bg-pdclr2/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-2xl rounded-[1.8rem] shadow-2xl overflow-hidden border border-pclr13 dark:border-pdclr13 animate-in zoom-in duration-300 flex flex-col max-h-[90vh]">
        
        {/* Cabecera */}
        <div className="p-5 sm:p-6 pb-4 border-b border-pclr13 dark:border-pdclr13 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[0.8em] font-black uppercase tracking-widest text-pclr10 dark:text-pdclr10">
              Evaluación de Beneficiarios
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-pclr4/60 dark:text-pdclr4/60 hover:text-pclr4 dark:hover:text-pdclr4 hover:bg-pclr3 dark:hover:bg-pdclr3 transition-colors text-lg"
            >
              ✕
            </button>
          </div>
          <h3 className="text-xl sm:text-2xl font-black uppercase text-pclr4 dark:text-pdclr4 leading-tight">
            {propuesta?.titulo}
          </h3>
          <p className="text-[0.85em] text-pclr4/70 dark:text-pdclr4/70 italic">
            Selecciona a un beneficiario con asistencia registrada para evaluar sus objetivos educativos en esta actividad.
          </p>

          {/* Barra de Progreso */}
          {asistentes.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <div className="flex justify-between items-center text-[0.8em] font-bold uppercase">
                <span className="text-pclr4/80 dark:text-pdclr4/80">
                  Progreso: {evaluadosCount} de {asistentes.length} evaluados
                </span>
                <span className="text-pclr10 dark:text-pdclr10 font-black">
                  {porcentajeProgreso}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-pclr3 dark:bg-pdclr3 overflow-hidden border border-pclr13/50 dark:border-pdclr13/50">
                <div 
                  className="h-full bg-pclr10 dark:bg-pdclr10 transition-all duration-500 rounded-full"
                  style={{ width: `${porcentajeProgreso}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Buscador */}
        {asistentes.length > 5 && (
          <div className="p-4 pb-2 border-b border-pclr13/60 dark:border-pdclr13/60 shrink-0">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="🔍 Buscar por nombre o apellido..."
              className="w-full px-4 py-2.5 rounded-xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 text-[0.9em] placeholder:text-pclr4/40 dark:placeholder:text-pdclr4/40 focus:outline-none focus:ring-2 focus:ring-pclr10"
            />
          </div>
        )}

        {/* Lista de Asistentes */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5 custom-scrollbar">
          {loading ? (
            <div className="py-20 text-center animate-pulse uppercase font-black text-[0.85em] opacity-50 tracking-widest text-pclr4 dark:text-pdclr4">
              Cargando nómina de asistentes...
            </div>
          ) : asistentes.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <span className="text-4xl block">📋</span>
              <div className="space-y-1">
                <p className="text-lg font-bold text-pclr4 dark:text-pdclr4">
                  No hay asistencia registrada aún
                </p>
                <p className="text-[0.85em] text-pclr4/60 dark:text-pdclr4/60 max-w-md mx-auto">
                  Para poder evaluar los objetivos educativos, primero debes registrar la asistencia de los beneficiarios en esta actividad.
                </p>
              </div>
              {onAbrirAsistencia && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onAbrirAsistencia()
                  }}
                  className="px-4 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-black uppercase text-[0.85em] rounded-xl shadow-md hover:brightness-110 active:scale-95 transition-all tracking-wider"
                >
                  👥 Ir a Registrar Asistencia
                </button>
              )}
            </div>
          ) : asistentesFiltrados.length === 0 ? (
            <div className="py-12 text-center text-pclr4/60 dark:text-pdclr4/60 italic text-[0.9em]">
              No se encontraron beneficiarios que coincidan con &ldquo;{busqueda}&rdquo;.
            </div>
          ) : (
            asistentesFiltrados.map((nnj) => {
              const evaluado = evaluadosIds.has(nnj.id)
              return (
                <div
                  key={nnj.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    evaluado
                      ? 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 hover:border-emerald-500/50'
                      : 'bg-pclr2 dark:bg-pdclr2 border-pclr13 dark:border-pdclr13 hover:border-pclr10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                      evaluado 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4'
                    }`}>
                      {nnj.nombres?.[0] || ''}{nnj.apellidos?.[0] || ''}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-[0.95em] text-pclr4 dark:text-pdclr4 truncate leading-snug">
                        {nnj.apellidos}, {nnj.nombres}
                      </h4>
                      <span className="text-[0.75em] text-pclr4/60 dark:text-pdclr4/60 block truncate">
                        {nnj.unidades?.nombre || 'Unidad'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {evaluado ? (
                      <span className="px-2.5 py-1 rounded-full text-[0.75em] font-extrabold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 flex items-center gap-1">
                        <span>✅</span>
                        <span className="hidden sm:inline">Evaluado</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[0.75em] font-extrabold uppercase bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1">
                        <span>⌛</span>
                        <span className="hidden sm:inline">Pendiente</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectNNJ(nnj, asistentes)}
                      className={`px-3 py-1.5 rounded-xl font-black uppercase text-[0.8em] tracking-wider transition-all shadow-sm flex items-center gap-1 ${
                        evaluado
                          ? 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr10 hover:text-pclr12 border border-pclr13 dark:border-pdclr13'
                          : 'bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 hover:brightness-110 active:scale-95'
                      }`}
                    >
                      <span>{evaluado ? 'Editar' : 'Evaluar'}</span>
                      <span>→</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-pclr13 dark:border-pdclr13 flex items-center justify-between gap-3 bg-pclr3 dark:bg-pdclr3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 font-bold uppercase rounded-xl tracking-wider text-[0.85em] hover:bg-pclr2 dark:hover:bg-pdclr2 transition-colors"
          >
            Cerrar
          </button>

          {asistentes.length > 0 && (
            <button
              type="button"
              onClick={handleComenzarEvaluacion}
              className="py-2.5 px-5 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-black uppercase rounded-xl tracking-wider text-[0.85em] shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <span>🚀</span>
              <span>{evaluadosCount === asistentes.length ? 'Revisar Evaluaciones' : 'Comenzar Evaluación Continua'}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  )
}
