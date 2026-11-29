'use client'

import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

/** Parsea fecha "YYYY-MM-DD" como hora local (evita desfase de timezone) */
function parseLocalDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null
  const parts = dateStr.split('-')
  if (parts.length < 3) return null
  const [y, m, d] = parts.map(Number)
  return new Date(y, m - 1, d)
}

function isLightColor(hexColor: string): boolean {
  if (!hexColor || !hexColor.startsWith('#')) return false
  const hex = hexColor.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16) || 0
  const g = parseInt(hex.substring(2, 4), 16) || 0
  const b = parseInt(hex.substring(4, 6), 16) || 0
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  return luminance > 0.6
}
import { getBitacoraName } from '@/lib/bitacora-utils'
import { UNIT_IDS } from '@/lib/unit-constants'
import { projectService } from '@/services/projectService'
import { isInactive } from '@/lib/roles'
import { supabase } from '@/lib/supabase'
import type { Perfil, CicloUnidad, CicloPropuesta, BitacoraPreData } from '@/types'
import { toast } from 'sonner';

interface CicloFase4EjecucionProps {
  perfil: Perfil
  cicloActivo: CicloUnidad
  propuestas: CicloPropuesta[]
  unitColor: string
  canManage: boolean
  isDirectivo: boolean
  readOnlyOverride: boolean
  actividadesAsistidas: CicloPropuesta[]
  setSelectedPropuesta: (prop: CicloPropuesta | null) => void
  setEvalActividadText: (val: string) => void
  setIsModEvalActividadOpen: (open: boolean) => void
  setIsModAsistenciaOpen: (open: boolean) => void
  setIsModResenaOpen: (open: boolean) => void
  setIsModEvalNNJOpen: (open: boolean) => void
  propuestasConAsistencia?: string[]
  onAbrirSelectorNNJ?: (prop: CicloPropuesta) => void
  setBitacoraPreData: (data: BitacoraPreData) => void
  setIsModBitacoraOpen: (open: boolean) => void
  setWizardProyecto: (proj: Record<string, unknown>) => void
  setWizardEsGrupal: (val: boolean) => void
  setIsWizardOpen: (open: boolean) => void
  onMover: (p: CicloPropuesta) => void
  onNuevaActividad: () => void
}

export default function CicloFase4Ejecucion({
  perfil,
  cicloActivo,
  propuestas,
  unitColor,
  canManage,
  isDirectivo,
  readOnlyOverride,
  actividadesAsistidas,
  setSelectedPropuesta,
  setEvalActividadText,
  setIsModEvalActividadOpen,
  setIsModAsistenciaOpen,
  setIsModResenaOpen,
  setIsModEvalNNJOpen,
  propuestasConAsistencia = [],
  onAbrirSelectorNNJ,
  setBitacoraPreData,
  setIsModBitacoraOpen,
  setWizardProyecto,
  setWizardEsGrupal,
  setIsWizardOpen,
  onMover,
  onNuevaActividad
}: CicloFase4EjecucionProps) {
  
  const inactive = isInactive(perfil)
  const [publishingId, setPublishingId] = useState<string | null>(null)

  const handlePublishActivity = async (actId: string) => {
    setPublishingId(actId)
    try {
      const { error } = await supabase
        .from('actividades_programadas')
        .update({ estado: 'publicado' })
        .eq('id', actId)
      if (error) throw error
      toast.success('Actividad publicada con éxito.')
      onNuevaActividad()
    } catch (err: unknown) {
      toast.error('Error al publicar: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setPublishingId(null)
    }
  }

  const handleProjectWizardOpen = async (titulo: string) => {
    const currentUnitId = cicloActivo?.unidad_id ?? perfil?.unidad_id
    if (currentUnitId == null) return
    try {
      const existingProj = await projectService.getProjectByTitleAndUnit(titulo, currentUnitId)
      if (existingProj) {
        setWizardProyecto(existingProj)
      } else {
        setWizardProyecto({ titulo })
      }
      setWizardEsGrupal(true)
      setIsWizardOpen(true)
    } catch (err: unknown) {
      toast.error('Error al buscar proyecto: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  const filteredPropuestas = propuestas
    .filter(p => p.seleccionada && p.fecha_programada && parseLocalDate(p.fecha_programada))
    .sort((a, b) => (parseLocalDate(a.fecha_programada)?.getTime() ?? 0) - (parseLocalDate(b.fecha_programada)?.getTime() ?? 0))

  const groupedByDate = useMemo(() => {
    const grouped = filteredPropuestas.reduce<Record<string, CicloPropuesta[]>>((acc, p) => {
      const d = parseLocalDate(p.fecha_programada)
      if (!d) return acc
      const key = format(d, 'yyyy-MM-dd')
      if (!acc[key]) acc[key] = []
      acc[key].push(p)
      return acc
    }, {})
    // Dentro de cada fecha: actividades programadas primero, luego el resto
    for (const key of Object.keys(grouped)) {
      grouped[key].sort((a, b) => {
        if (a.es_actividad_programada && !b.es_actividad_programada) return -1
        if (!a.es_actividad_programada && b.es_actividad_programada) return 1
        return 0
      })
    }
    return grouped
  }, [filteredPropuestas])

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-1 text-center md:text-left">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h3 className="text-2xl font-black font-display uppercase tracking-tight text-pclr4 dark:text-pdclr4">Ejecución de Actividades</h3>
            <p className="text-sm opacity-60 font-medium italic font-body">
              Es hora de vivir la aventura. Registra la historia de cada actividad a medida que ocurre.
            </p>
          </div>
          {canManage && cicloActivo.fase_actual === 4 && !inactive && (
            <button 
              onClick={onNuevaActividad}
              style={{ 
                backgroundColor: unitColor, 
                color: isLightColor(unitColor) ? '#1b1b1b' : '#ffffff' 
              }}
              className="px-6 py-3 font-black uppercase rounded-2xl shadow-lg hover:scale-105 active:scale-95 transition-all text-sm tracking-widest shrink-0 border-none"
            >
              🆕 Nueva Actividad
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-8">
        {Object.entries(groupedByDate).map(([dateKey, items]) => {
          const dateObj = parseLocalDate(dateKey) ?? new Date()
          const dayName = format(dateObj, 'EEEE', { locale: es })
          const dayNumber = format(dateObj, 'dd')
          const monthYear = format(dateObj, 'MMM yyyy', { locale: es })

          return (
            <div key={dateKey} className="space-y-3">
              <div className="flex items-center gap-3 px-2">
                <div 
                  className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-sm" 
                  style={{ 
                    backgroundColor: unitColor, 
                    color: isLightColor(unitColor) ? '#1b1b1b' : '#ffffff',
                    border: `2px solid ${unitColor}40` 
                  }}
                >
                  <span className="text-3xl font-black font-display leading-none">{dayNumber}</span>
                  <span className="text-[0.8em] font-bold uppercase leading-none mt-0.5">{monthYear.split(' ')[0]}</span>
                </div>
                <div>
                  <p className="text-lg font-black font-display uppercase text-pclr4 dark:text-pdclr4 capitalize">{dayName}</p>
                  <p className="text-sm opacity-50 font-medium">{monthYear}</p>
                </div>
                <div className="flex-1 border-b-2 border-dashed ml-2" style={{ borderColor: unitColor + '30' }} />
              </div>

              <div className="grid gap-4 ml-0 md:ml-20">
                {items.map(p => (
                  <div 
                    key={p.id} 
                    className="p-4 rounded-[1.5rem] bg-pclr1 dark:bg-pdclr1 border-2 border-pclr13 dark:border-pdclr13 shadow-sm flex flex-col gap-4 relative overflow-hidden group hover:shadow-xl transition-all"
                  >
                    <div className="flex flex-col justify-between space-y-4 font-body">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-xl font-bold uppercase leading-tight text-pclr4 dark:text-pdclr4">{p.titulo}</h4>
                          {canManage && cicloActivo.fase_actual === 4 && !inactive && (
                            <button 
                              onClick={() => onMover(p)}
                              className="px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider text-pclr4 dark:text-pdclr4 bg-pclr3/70 dark:bg-pdclr3 hover:bg-pclr3 dark:hover:bg-pdclr10 border border-pclr13 dark:border-pdclr13 transition-all flex items-center gap-1 shrink-0"
                            >
                              📅 Mover
                            </button>
                          )}
                        </div>
                        {p.es_especialidad && p.autor && (
                          <p className="text-[0.8em] font-bold text-pclr4 dark:text-pdclr4 uppercase tracking-wider">
                            Scout: {p.autor.nombres} {p.autor.apellidos}
                          </p>
                        )}
                        <p className="text-sm italic opacity-70 line-clamp-3">{p.descripcion}</p>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3">
                        {p.es_actividad_programada ? (
                          <div className="flex items-center gap-2">
                            {(() => {
                              const badgeBg = p.es_especialidad ? '#a855f7' : unitColor
                              const badgeText = isLightColor(badgeBg) ? '#1b1b1b' : '#ffffff'
                              return (
                                <span 
                                  className="px-2.5 py-0.5 rounded-full text-[0.8em] font-extrabold uppercase shadow-sm border border-black/10"
                                  style={{ backgroundColor: badgeBg, color: badgeText }}
                                >
                                  {p.es_especialidad ? '🎖️ Especialidad' : '📅 Unidad'}
                                </span>
                              )
                            })()}
                            {canManage && p.actividad_programada_estado === 'borrador' && (
                              <button
                                onClick={() => handlePublishActivity(p.id)}
                                disabled={publishingId === p.id}
                                className="px-3 py-1 rounded-full text-[0.75em] font-extrabold uppercase bg-pclr6 text-white hover:brightness-110 disabled:opacity-50 transition-all shadow-sm"
                              >
                                {publishingId === p.id ? '...' : '📤 Publicar'}
                              </button>
                            )}
                          </div>
                        ) : p.articulo ? (
                          <a 
                            href={`/blog/actividades/${p.articulo.slug}`} 
                            target="_blank" 
                            className="px-3 py-1.5 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-pclr3 dark:hover:bg-pdclr10 hover:scale-105 transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <span>📋</span> Ficha de Actividad
                          </a>
                        ) : p.es_grupal_global && p.fichas_vinculadas && p.fichas_vinculadas.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {p.fichas_vinculadas.map((f: any) => (
                              <a 
                                key={f.id} 
                                href={`/blog/actividades/${f.slug}`} 
                                target="_blank"
                                className="px-3 py-1.5 rounded-xl bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 text-xs font-bold hover:brightness-125 transition-all flex items-center gap-1 shadow-sm"
                              >
                                📋 {f.titulo}
                              </a>
                            ))}
                          </div>
                        ) : p.es_grupal_global ? (
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider opacity-60 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pclr3/50 dark:bg-pdclr3/50 border border-pclr13 dark:border-pdclr13">
                            <span>👥</span> Actividad Grupal
                          </span>
                        ) : (
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider opacity-50 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pclr3/40 dark:bg-pdclr3/40 border border-pclr13 dark:border-pdclr13">
                            <span>⚠️</span> Sin Ficha
                          </span>
                        )}
                        
                        {(cicloActivo?.unidad_id ?? perfil?.unidad_id) != null && ((cicloActivo?.unidad_id ?? perfil?.unidad_id) === UNIT_IDS.AVANZADA || (cicloActivo?.unidad_id ?? perfil?.unidad_id) === UNIT_IDS.CLAN) && (
                          <button
                            onClick={() => handleProjectWizardOpen(p.titulo)}
                            className="px-3 py-1.5 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-pclr3 dark:hover:bg-pdclr10 hover:scale-105 transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <span>📋</span> Proyecto {(cicloActivo?.unidad_id ?? perfil?.unidad_id) === UNIT_IDS.AVANZADA ? 'Empresa' : '12 Pasos'}
                          </button>
                        )}

                        {canManage && cicloActivo.fase_actual === 4 && !inactive && (
                          <button 
                            onClick={() => {
                              setSelectedPropuesta(p);
                              setEvalActividadText(p.evaluacion || '');
                              setIsModEvalActividadOpen(true);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider transition-all flex items-center gap-1.5 border hover:scale-105 shadow-sm ${
                              p.evaluacion 
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-400/40 font-extrabold' 
                                : 'bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border-pclr13 dark:border-pdclr13 hover:bg-pclr3 dark:hover:bg-pdclr10'
                            }`}
                          >
                            <span>{p.evaluacion ? '✅' : '📝'}</span> {p.evaluacion ? 'Evaluada' : 'Evaluar'}
                          </button>
                        )}

                        {canManage && cicloActivo.fase_actual === 4 && (
                          <button 
                            onClick={() => {
                              setSelectedPropuesta(p);
                              setIsModAsistenciaOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-pclr3 dark:hover:bg-pdclr10 hover:scale-105 transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <span>👥</span> Asistencia
                          </button>
                        )}

                        {canManage && cicloActivo.fase_actual === 4 && !inactive && (() => {
                          const tieneAsistencia = propuestasConAsistencia.includes(p.id)
                          return (
                            <button 
                              type="button"
                              onClick={() => {
                                if (tieneAsistencia && onAbrirSelectorNNJ) {
                                  onAbrirSelectorNNJ(p)
                                }
                              }}
                              disabled={!tieneAsistencia}
                              title={!tieneAsistencia ? "Debes pasar asistencia antes de evaluar los objetivos de los NNJ en esta actividad" : "Evaluar objetivos educativos alcanzados por los NNJ asistentes"}
                              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider transition-all flex items-center gap-1.5 border shadow-sm ${
                                tieneAsistencia
                                  ? 'bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 hover:brightness-110 hover:scale-105 cursor-pointer border-pclr14 dark:border-pdclr14'
                                  : 'bg-pclr3/40 dark:bg-pdclr3/40 text-pclr4/50 dark:text-pdclr4/50 border-pclr13/40 dark:border-pdclr13/40 cursor-not-allowed opacity-60'
                              }`}
                            >
                              <span>{tieneAsistencia ? '🎯' : '🔒'}</span> Evaluar NNJ
                            </button>
                          )
                        })()}

                        {!isDirectivo && cicloActivo.fase_actual === 4 && !readOnlyOverride && !inactive && (
                          <button 
                            onClick={() => {
                              setSelectedPropuesta(p);
                              setIsModResenaOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-pclr3 dark:hover:bg-pdclr10 hover:scale-105 transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <span>⭐</span> Calificar
                          </button>
                        )}

                        {!isDirectivo && cicloActivo.fase_actual === 4 && !readOnlyOverride && actividadesAsistidas.some(a => a.id === p.id) && (
                          <button 
                            onClick={() => {
                              setSelectedPropuesta(p);
                              setIsModEvalNNJOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-pclr3 dark:hover:bg-pdclr10 hover:scale-105 transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <span>🎯</span> Evaluar Objetivos
                          </button>
                        )}
                      </div>
                      
                      {cicloActivo.fase_actual === 4 && !readOnlyOverride && !inactive && (
                        <button 
                          onClick={() => {
                            setBitacoraPreData({
                              titulo: `Aventura: ${p.titulo}`,
                              historia: `El día de hoy realizamos la actividad "${p.titulo}". \n\nLo que más nos gustó fue...\nLo que aprendimos fue...`,
                              fecha_suceso: p.fecha_programada,
                              excluir_dirigentes: false
                            })
                            setIsModBitacoraOpen(true)
                          }}
                          style={{ 
                            backgroundColor: unitColor, 
                            color: isLightColor(unitColor) ? '#1b1b1b' : '#ffffff' 
                          }}
                          className="w-full sm:w-auto px-6 py-4 text-[0.9em] font-black uppercase rounded-2xl shadow-lg hover:scale-105 active:scale-95 transition-all tracking-widest flex items-center justify-center gap-2 border-none"
                        >
                          <span>📸</span> Escribir en {getBitacoraName(cicloActivo?.unidad_id ?? perfil.unidad_id ?? null)}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}

        {filteredPropuestas.length === 0 && (
          <div className="py-20 text-center border-4 border-dashed border-pclr13 dark:border-pdclr13 rounded-[3rem] opacity-30">
            <span className="text-5xl block mb-4">🏕️</span>
            <p className="text-xl font-black uppercase">No hay actividades agendadas</p>
            <p className="font-medium italic">Debes planificar actividades en la Fase 3 primero.</p>
            {canManage && cicloActivo.fase_actual === 4 && !inactive && (
              <button 
                onClick={onNuevaActividad}
                style={{ 
                  backgroundColor: unitColor, 
                  color: isLightColor(unitColor) ? '#1b1b1b' : '#ffffff' 
                }}
                className="mt-6 px-8 py-3 font-black uppercase rounded-2xl shadow-lg hover:scale-105 active:scale-95 transition-all text-sm tracking-widest border-none"
              >
                🆕 Crear Primera Actividad
              </button>
            )}
          </div>
        )}
        {cicloActivo.fase_actual > 4 && (
           <div className="py-4 text-center opacity-30 text-[0.8em] font-black uppercase tracking-widest border-t border-dashed border-pclr13 dark:border-pdclr13 mt-4">
             🔒 Modo Lectura (Ejecución Finalizada)
           </div>
        )}
      </div>
    </div>
  )
}
