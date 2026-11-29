'use client'

import React from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { getObjetivoTerm } from '@/lib/progression-utils'
import { useTheme } from '@/contexts/theme-context'
import RadarProgresion from '../progresion/radar_progresion'
import type { Perfil, CicloUnidad, CicloPropuesta, ObjetivoMetadata } from '@/types'

/** Parsea fecha "YYYY-MM-DD" como hora local (evita desfase de timezone) */
function parseLocalDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null
  const parts = dateStr.split('-')
  if (parts.length < 3) return null
  const [y, m, d] = parts.map(Number)
  return new Date(y, m - 1, d)
}

/** Calcula la luminancia relativa (WCAG 2.1) */
function getLuminance(hexColor: string): number {
  if (!hexColor || !hexColor.startsWith('#')) return 0.5
  const hex = hexColor.replace('#', '')
  if (hex.length < 6) return 0.5
  const r = parseInt(hex.substring(0, 2), 16) / 255
  const g = parseInt(hex.substring(2, 4), 16) / 255
  const b = parseInt(hex.substring(4, 6), 16) / 255

  const a = [r, g, b].map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]
}

/** Convierte Hex a HSL, ajusta luminosidad y devuelve nuevo Hex garantizando contraste legible */
function adjustHexLightness(hexColor: string, targetL: number): string {
  if (!hexColor || !hexColor.startsWith('#')) return hexColor
  const hex = hexColor.replace('#', '')
  if (hex.length < 6) return hexColor
  let r = parseInt(hex.substring(0, 2), 16) / 255
  let g = parseInt(hex.substring(2, 4), 16) / 255
  let b = parseInt(hex.substring(4, 6), 16) / 255

  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h /= 6
  }

  const newL = Math.max(0.1, Math.min(0.95, targetL))
  const newS = Math.min(s, 0.85)

  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1/6) return p + (q - p) * 6 * t
    if (t < 1/2) return q
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6
    return p
  }

  const q = newL < 0.5 ? newL * (1 + newS) : newL + newS - newL * newS
  const p = 2 * newL - q
  r = hue2rgb(p, q, h + 1/3)
  g = hue2rgb(p, q, h)
  b = hue2rgb(p, q, h - 1/3)

  const toHex = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/** Genera la paleta accesible para modo claro y modo oscuro */
function getContrastPalette(baseColor: string) {
  const safeBase = baseColor && baseColor.startsWith('#') ? baseColor : '#cb3327'
  const lum = getLuminance(safeBase)

  // Texto modo claro: oscuro y legible sobre fondo claro (luminancia <= 0.35)
  const textLight = lum > 0.35 ? adjustHexLightness(safeBase, 0.30) : safeBase

  // Texto modo oscuro: luminoso y nítido sobre fondo oscuro (luminancia >= 0.68)
  const textDark = lum < 0.40 ? adjustHexLightness(safeBase, 0.68) : safeBase

  // Botón modo claro
  const btnBgLight = safeBase
  const btnTextLight = getLuminance(btnBgLight) > 0.45 ? '#1b1b1b' : '#ffffff'

  // Botón modo oscuro: elevar si es demasiado oscuro para distinguirse del fondo
  const btnBgDark = lum < 0.20 ? adjustHexLightness(safeBase, 0.35) : safeBase
  const btnTextDark = getLuminance(btnBgDark) > 0.45 ? '#1b1b1b' : '#ffffff'

  return {
    textLight,
    textDark,
    btnBgLight,
    btnTextLight,
    btnBgDark,
    btnTextDark,
  }
}

interface CicloFase5EvaluacionProps {
  perfil: Perfil
  cicloActivo: CicloUnidad
  propuestas: CicloPropuesta[]
  votos: Array<{ propuesta_id: string; perfil_id: string; cantidad: number }>
  objetivosTrabajados: ObjetivoMetadata[]
  unitColor: string
  canManage: boolean
  isDirectivo: boolean
  readOnlyOverride: boolean
  actividadesAsistidas: CicloPropuesta[]
  nnjEvaluables: Array<{ id: string; nombres: string; apellidos: string; unidad_id?: number | null; actividades: CicloPropuesta[] }>
  evaluacionGeneral: string
  setEvaluacionGeneral: (val: string) => void
  evaluacionEnfasis: string
  setEvaluacionEnfasis: (val: string) => void
  setSelectedPropuesta: (prop: CicloPropuesta | null) => void
  setIsModEvalNNJOpen: (open: boolean) => void
  setSelectedNNJ: (nnj: { id: string; nombres: string; apellidos: string; unidad_id?: number | null; actividades: CicloPropuesta[] } | null) => void
  setIsModRadarOpen: (open: boolean) => void
  cerrarCiclo: () => void
  guardarEvaluacion: () => void
}

export default function CicloFase5Evaluacion({
  perfil,
  cicloActivo,
  propuestas,
  votos,
  objetivosTrabajados,
  unitColor,
  canManage,
  isDirectivo,
  readOnlyOverride,
  actividadesAsistidas,
  nnjEvaluables,
  evaluacionGeneral,
  setEvaluacionGeneral,
  evaluacionEnfasis,
  setEvaluacionEnfasis,
  setSelectedPropuesta,
  setIsModEvalNNJOpen,
  setSelectedNNJ,
  setIsModRadarOpen,
  cerrarCiclo,
  guardarEvaluacion
}: CicloFase5EvaluacionProps) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const palette = getContrastPalette(unitColor || '#cb3327')
  const radarUnitColor = isDark ? palette.textDark : palette.textLight

  return (
    <div 
      className="space-y-8 animate-in slide-in-from-bottom-4 duration-500 font-body"
      style={{
        '--unit-text-light': palette.textLight,
        '--unit-text-dark': palette.textDark,
        '--unit-btn-bg-light': palette.btnBgLight,
        '--unit-btn-text-light': palette.btnTextLight,
        '--unit-btn-bg-dark': palette.btnBgDark,
        '--unit-btn-text-dark': palette.btnTextDark,
      } as React.CSSProperties}
    >
      
      {/* VISTA NNJ: Autoevaluación Personal */}
      {!isDirectivo && !readOnlyOverride && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-2xl font-black font-display uppercase tracking-tight text-pclr4 dark:text-pdclr4">Mi Progresión Personal</h3>
            <p className="text-[1em] opacity-80 font-medium italic">
              Evalúa tu desarrollo en las actividades a las que fuiste en este ciclo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {actividadesAsistidas.map(act => (
              <div key={act.id} className="p-3 bg-pclr1 dark:bg-pdclr1 rounded-[1rem] border-2 border-pclr13 dark:border-pdclr13 flex items-center justify-between gap-4 group hover:border-pclr14 transition-all">
                <div className="flex-1">
                  <span className="text-[0.8em] font-black uppercase opacity-60 tracking-widest leading-none block mb-[-4px]">
                    {act.fecha_programada && parseLocalDate(act.fecha_programada) && format(parseLocalDate(act.fecha_programada)!, 'dd MMMM', { locale: es })}
                  </span>
                  <h4 className="font-bold uppercase text-pclr4 dark:text-pdclr4 line-clamp-1">{act.titulo}</h4>
                </div>
                {cicloActivo.fase_actual === 5 && (
                  <button 
                    onClick={() => {
                      setSelectedPropuesta(act)
                      setIsModEvalNNJOpen(true)
                    }}
                    className="px-3 py-1.5 text-[0.85em] font-black uppercase rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all tracking-wider border border-pclr13 dark:border-pdclr13 flex items-center gap-1.5 bg-unit-adaptive"
                  >
                    <span>🎯</span> Evaluar {getObjetivoTerm(cicloActivo?.unidad_id ?? perfil.unidad_id ?? 1)}s
                  </button>
                )}
              </div>
            ))}
            {actividadesAsistidas.length === 0 && (
              <div className="col-span-full py-20 text-center border-4 border-dashed rounded-[1rem] opacity-30">
                <p className="font-black uppercase text-sm">No registras asistencias en este ciclo aún.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISTA DIRIGENTE: Evaluación de NNJ */}
      {canManage && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h4 className="text-[1em] font-black uppercase tracking-widest text-unit-adaptive">Progresión Personal de los NNJ</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {nnjEvaluables.map(nnj => (
              <div key={nnj.id} className="p-3 bg-pclr1 dark:bg-pdclr1 rounded-[1rem] border-2 border-pclr13 dark:border-pdclr13 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 flex items-center justify-center font-black text-xs">
                    {nnj.nombres[0]}{nnj.apellidos[0]}
                  </div>
                  <div className="flex-1">
                    <h5 className="text-[1em] font-bold uppercase leading-none text-unit-adaptive">{nnj.nombres}</h5>
                    <p className="text-[0.9em] leading-none text-pclr4 dark:text-pdclr4">{nnj.apellidos}</p>
                    <p className="text-[0.8em] text-pclr4/70 dark:text-pdclr4/70 font-semibold">
                      {nnj.actividades.length} Actividades asistidas
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[0.85em] font-bold uppercase tracking-wider text-pclr4/70 dark:text-pdclr4/70">Evaluar actividades:</p>
                  <div className="flex flex-wrap gap-2">
                    {nnj.actividades.map((act: CicloPropuesta) => (
                      <button 
                        key={act.id}
                        type="button"
                        onClick={() => {
                          if (cicloActivo.fase_actual !== 5) return;
                          setSelectedPropuesta(act)
                          setSelectedNNJ(nnj)
                          setIsModEvalNNJOpen(true)
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[0.9em] font-bold transition-all border ${
                          cicloActivo.fase_actual === 5 
                            ? 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr10 hover:text-pclr12 border-pclr13 dark:border-pdclr13 shadow-sm' 
                            : 'bg-pclr3/50 dark:bg-pdclr3/50 text-pclr4/50 dark:text-pdclr4/50 opacity-50 cursor-not-allowed border-pclr13/50'
                        }`}
                        title={cicloActivo.fase_actual === 5 ? `Evaluar ${act.titulo}` : 'Solo disponible en Fase 5'}
                      >
                        {act.titulo.substring(0, 15)}...
                      </button>
                    ))}
                    {nnj.actividades.length === 0 && (
                      <p className="text-[1em] italic text-pclr4/70 dark:text-pdclr4/70">Sin asistencias registradas.</p>
                    )}
                  </div>
                </div>

                <button 
                  onClick={() => {
                    setSelectedNNJ(nnj);
                    setIsModRadarOpen(true);
                  }}
                  className="w-full py-2.5 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr10 hover:text-pclr12 border border-pclr13 dark:border-pdclr13 text-[0.9em] font-bold uppercase rounded-xl shadow-sm hover:scale-[1.02] active:scale-95 transition-all tracking-wider flex items-center justify-center gap-2"
                >
                  <span>📊</span> Ver Radar de Progresión
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VISTA NNJ: Mi Radar */}
      {!isDirectivo && !readOnlyOverride && actividadesAsistidas.length > 0 && (
        <div className="space-y-4 bg-pclr1 dark:bg-pdclr1 p-3 rounded-[1rem] border border-pclr13 dark:border-pdclr13 shadow-sm">
          <h4 className="font-bold uppercase tracking-widest text-center text-unit-adaptive">Mi Radar de Desarrollo 360º</h4>
          <RadarProgresion perfilId={perfil.id} unidadColor={radarUnitColor} />
        </div>
      )}

      {/* VISTA DIRIGENTE: Evaluación del Ciclo */}
      {canManage && (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pt-8 border-t border-pclr13 dark:border-pdclr13">
          <div className="space-y-1">
            <h3 className="text-2xl font-black font-display uppercase tracking-tight text-unit-adaptive">Evaluación del Ciclo</h3>
            <p className="text-[1em] text-pclr4/70 dark:text-pdclr4/70 font-medium italic">
              Revisión de los objetivos alcanzados y cierre pedagógico.
            </p>
          </div>
          {canManage && cicloActivo.fase_actual === 5 && !readOnlyOverride && (
            <button 
              onClick={cerrarCiclo}
              className="px-4 py-3 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-black uppercase rounded-2xl shadow-lg hover:brightness-110 active:scale-95 transition-all text-[0.9em] flex items-center gap-2 border-none"
            >
              <span>🔒</span> Cerrar Ciclo Oficialmente
            </button>
          )}
        </div>
      )}

      {/* SECCIÓN DE EVALUACIONES POR ACTIVIDAD (INSUMO) */}
      <div className="space-y-3 bg-pclr1 dark:bg-pdclr1 p-3 rounded-[1rem] border border-pclr13 dark:border-pdclr13 shadow-sm">
        <h4 className="text-[1em] font-bold uppercase text-unit-adaptive">Evaluaciones de Actividades Ejecutadas</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {propuestas.filter(p => p.seleccionada && !p.es_actividad_programada).map(p => (
            <div key={p.id} className="p-3 rounded-2xl bg-pclr3 dark:bg-pdclr3 border border-pclr13 dark:border-pdclr13 space-y-2">
              <div className="flex justify-between items-start gap-2">
                <h5 className="text-[1em] font-bold uppercase text-pclr4 dark:text-pdclr4 leading-snug">{p.titulo}</h5>
                {p.evaluacion ? (
                  <span className="text-[16px] shrink-0">✅</span>
                ) : (
                  <span className="text-[16px] animate-pulse shrink-0">⌛</span>
                )}
              </div>
              <p className="text-[0.85em] italic leading-relaxed text-pclr4/80 dark:text-pdclr4/80">
                {p.evaluacion || 'Sin evaluación registrada aún.'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* SECCIÓN DE EVALUACIÓN CUALITATIVA */}
      <div className="bg-pclr1 dark:bg-pdclr1 p-4 rounded-[1rem] border border-pclr13 dark:border-pdclr13 shadow-sm space-y-6">
        <h4 className="text-[1em] font-black uppercase tracking-widest text-unit-adaptive">Evaluación Cualitativa</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[1em] font-bold uppercase text-unit-adaptive block">
              Evaluación del Énfasis
            </label>
            <p className="text-[0.85em] font-bold text-pclr4/70 dark:text-pdclr4/70 uppercase tracking-wider italic mb-2">
              ¿Se logró el objetivo de: &ldquo;{cicloActivo.enfasis}&rdquo;?
            </p>
            {canManage && cicloActivo.fase_actual === 5 ? (
              <textarea 
                value={evaluacionEnfasis}
                onChange={e => setEvaluacionEnfasis(e.target.value)}
                placeholder="Redacta cómo el énfasis se vivió en las actividades..."
                className="w-full p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 placeholder:text-pclr4/40 dark:placeholder:text-pdclr4/40 font-body text-[0.9em] min-h-[150px] focus:outline-none focus:ring-2 focus:ring-pclr10"
              />
            ) : (
              <p className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 font-body text-[0.9em] min-h-[150px] italic text-pclr4/80 dark:text-pdclr4/80 whitespace-pre-wrap">
                {evaluacionEnfasis || 'Los dirigentes aún no redactan esta evaluación.'}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-[1em] font-bold uppercase text-unit-adaptive block">
              Evaluación General del Ciclo
            </label>
            <p className="text-[0.85em] font-bold text-pclr4/70 dark:text-pdclr4/70 uppercase tracking-wider italic mb-2">
              Conclusiones de la unidad y pasos a seguir.
            </p>
            {canManage && cicloActivo.fase_actual === 5 ? (
              <textarea 
                value={evaluacionGeneral}
                onChange={e => setEvaluacionGeneral(e.target.value)}
                placeholder="Redacta el consenso del Consejo de Unidad..."
                className="w-full p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 placeholder:text-pclr4/40 dark:placeholder:text-pdclr4/40 font-body text-[0.9em] min-h-[150px] focus:outline-none focus:ring-2 focus:ring-pclr10"
              />
            ) : (
              <p className="p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 font-body text-[0.9em] min-h-[150px] italic text-pclr4/80 dark:text-pdclr4/80 whitespace-pre-wrap">
                {evaluacionGeneral || 'Los dirigentes aún no redactan esta evaluación.'}
              </p>
            )}
          </div>
        </div>

        {canManage && cicloActivo.fase_actual === 5 && (
          <div className="flex justify-end pt-4">
            <button 
              onClick={guardarEvaluacion}
              className="px-6 py-3 font-black uppercase rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all text-[0.85em] tracking-wider border border-pclr13 dark:border-pdclr13 bg-unit-adaptive"
            >
              Guardar Evaluaciones Cualitativas
            </button>
          </div>
        )}
      </div>

      {/* SECCIÓN DE RESUMEN ESTADÍSTICO Y OBJETIVOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-8 border-t border-pclr13 dark:border-pdclr13">
        {/* Resumen de Actividades */}
        <div className="lg:col-span-1 space-y-3 bg-pclr1 dark:bg-pdclr1 p-3 rounded-[1rem] border border-pclr13 dark:border-pdclr13 shadow-sm">
          <h4 className="font-bold uppercase text-unit-adaptive">Resumen Estadístico</h4>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3.5 bg-pclr3 dark:bg-pdclr3 rounded-2xl border border-pclr13/50 dark:border-pdclr13/50">
              <span className="text-sm font-bold uppercase text-pclr4/70 dark:text-pdclr4/70">Ideas Propuestas</span>
              <span className="text-2xl font-black text-unit-adaptive">{propuestas.filter(p => !p.es_actividad_programada).length}</span>
            </div>
            <div className="flex justify-between items-center p-3.5 bg-pclr3 dark:bg-pdclr3 rounded-2xl border border-pclr13/50 dark:border-pdclr13/50">
              <span className="text-sm font-bold uppercase text-pclr4/70 dark:text-pdclr4/70">Votos Emitidos</span>
              <span className="text-2xl font-black text-unit-adaptive">{votos.length}</span>
            </div>
            <div className="flex justify-between items-center p-3.5 bg-pclr3 dark:bg-pdclr3 rounded-2xl border border-pclr13/50 dark:border-pdclr13/50">
              <span className="text-sm font-bold uppercase text-pclr4/70 dark:text-pdclr4/70">Actividades Ejecutadas</span>
              <span className="text-2xl font-black text-unit-adaptive">{propuestas.filter(p => p.seleccionada && !p.es_actividad_programada).length}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-pclr13 dark:border-pdclr13">
            <p className="text-[0.85em] font-black uppercase text-pclr4/70 dark:text-pdclr4/70 mb-1">Diagnóstico Inicial:</p>
            <p className="text-[0.9em] italic leading-relaxed text-pclr4 dark:text-pdclr4">&ldquo;{cicloActivo.diagnostico}&rdquo;</p>
          </div>
        </div>

        {/* Objetivos Educativos Trabajados */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-3 bg-pclr1 dark:bg-pdclr1 rounded-[1rem] border border-pclr13 dark:border-pdclr13 shadow-sm">
            <h4 className="font-bold uppercase text-unit-adaptive">Objetivos Educativos Trabajados</h4>
          </div>

          {objetivosTrabajados.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
              {Object.entries(
                objetivosTrabajados.reduce((acc: Record<string, ObjetivoMetadata[]>, obj: ObjetivoMetadata) => {
                  if (!acc[obj.area]) acc[obj.area] = []
                  acc[obj.area].push(obj)
                  return acc
                }, {})
              ).map(([area, objs]: [string, ObjetivoMetadata[]]) => (
                <div key={area} className="p-3 rounded-2xl bg-pclr1 dark:bg-pdclr1 border-2 border-pclr13 dark:border-pdclr13 shadow-sm space-y-3 font-body">
                  <div className="flex justify-between items-center border-b border-pclr13 dark:border-pdclr13 pb-2">
                    <span className="text-sm font-black uppercase tracking-widest text-unit-adaptive">{area}</span>
                    <span className="w-8 h-8 rounded-full bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 flex items-center justify-center text-xs font-black">{objs.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {Array.from(new Set(objs.map((o: ObjetivoMetadata) => o.texto))).map((textoStr: string, idx) => (
                      <p key={idx} className="text-[0.95em] leading-relaxed flex gap-2 text-pclr4 dark:text-pdclr4">
                        <span className="mt-0.5 text-unit-adaptive">•</span> {textoStr}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-20 text-center border-4 border-dashed border-pclr13 dark:border-pdclr13 rounded-[2rem] opacity-40 bg-pclr3 dark:bg-pdclr3">
              <span className="text-5xl block mb-4">📊</span>
              <p className="text-xl font-black uppercase text-pclr4 dark:text-pdclr4">Sin objetivos registrados</p>
              <p className="font-medium italic text-pclr4/70 dark:text-pdclr4/70">No se vincularon fichas técnicas a las actividades de este ciclo.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  )
}
