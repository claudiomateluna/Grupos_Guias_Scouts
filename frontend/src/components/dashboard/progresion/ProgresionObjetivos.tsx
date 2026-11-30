'use client'

import React, { useMemo } from 'react'
import RadarChartLazy from './RadarChartLazy'
import { getEvalLabel, EVAL_SCALE } from '@/lib/progression-utils'
import { ProgresionArea } from '@/types'
import type { ProgresionObjetivo as ProgresionObjetivoBase } from '@/types'
import type { Perfil } from '@/types'

type ProgresionObjetivo = ProgresionObjetivoBase & { texto_terminal?: string; texto_infantil?: string }

function isLightColor(hexColor: string): boolean {
  if (!hexColor || !hexColor.startsWith('#')) return false
  const hex = hexColor.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16) || 0
  const g = parseInt(hex.substring(2, 4), 16) || 0
  const b = parseInt(hex.substring(4, 6), 16) || 0
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  return luminance > 0.6
}

interface AvanceDefault {
  objetivo_id: string
  estado?: string | null
  valor?: number | null
  valor_dirigente?: number | null
  valor_apoderado?: number | null
}

interface ProgresionObjetivosProps {
  areas: ProgresionArea[]
  objetivosDefault: ProgresionObjetivo[]
  avanceDefault: AvanceDefault[]
  searchQuery: string
  setSearchQuery: (q: string) => void
  expandedAreas: number[]
  setExpandedAreas: (ids: number[]) => void
  isMounted: boolean
  getRadarData: () => { subject: string; Autoevaluacion: number; Dirigente: number; Apoderado: number; fullMark: number }[]
  termObj: string
  themePrimary: string
  themeSecondary: string
  perfil: Perfil
  isOwner: boolean
  isParent: boolean
  isLeader: boolean
  inactive: boolean
  handleLeaderValidateDefault: (objId: string, estado: string) => void
  handleSelfEvalValue: (objId: string, val: number) => void
  handleLeaderEvalValue: (objId: string, val: number) => void
  handleParentEvalValue: (objId: string, val: number) => void
  onOpenEvalModal?: (obj: ProgresionObjetivo, currentVal?: number | null, role?: 'self' | 'leader' | 'parent') => void
  isManada: boolean
  isCompania: boolean
  isTropa: boolean
  isAvanzada: boolean
  isClan: boolean
  isBandada?: boolean
}

const ProgresionObjetivos = React.memo(function ProgresionObjetivos({
  areas,
  objetivosDefault,
  avanceDefault,
  searchQuery,
  setSearchQuery,
  expandedAreas,
  setExpandedAreas,
  isMounted,
  getRadarData,
  termObj,
  themePrimary,
  themeSecondary,
  perfil,
  isOwner,
  isParent,
  isLeader,
  inactive,
  handleLeaderValidateDefault,
  handleSelfEvalValue,
  handleLeaderEvalValue,
  handleParentEvalValue,
  onOpenEvalModal,
  isManada,
  isCompania,
  isTropa,
  isAvanzada,
  isClan,
  isBandada = false,
}: ProgresionObjetivosProps) {
  const unitNameLower = (perfil.unidades?.nombre || '').toLowerCase()
  const resolvedIsBandada = isBandada || unitNameLower.includes('bandada') || unitNameLower.includes('golondrina') || perfil.unidad_id === 6
  const unitFolder = resolvedIsBandada ? 'bandada' : isManada ? 'manada' : isCompania ? 'compania' : isTropa ? 'tropa' : isAvanzada ? 'avanzada' : isClan ? 'clan' : (unitNameLower.includes('tropa') ? 'tropa' : 'manada')
  const textOnPrimary = isLightColor(themePrimary) ? (themeSecondary || '#1b1b1b') : '#ffffff'

  return (
    <div className="space-y-6 bg-pclr3 dark:bg-pdclr3 p-2 rounded-[1rem] border border-pclr13 dark:border-pdclr13 shadow-xl">
      <div>
        <h3 className="font-bold uppercase text-[1.5em] text-pclr4 dark:text-pdclr4">
          🎯 Objetivos Educativos de la Unidad
        </h3>
        <p className="text-[0.9em] font-bold text-pclr7 mt-1">
          Revisa y evalúa tus objetivos organizados por áreas de desarrollo.
        </p>
      </div>

      {/* Gráfico de Radar de Progresión (1 a 8) */}
      {isMounted && areas.length > 0 && (() => {
        const radarData = getRadarData()
        const hasEvaluations = avanceDefault.some(a =>
          (a.valor !== null && a.valor !== undefined) ||
          (a.valor_dirigente !== null && a.valor_dirigente !== undefined) ||
          (a.valor_apoderado !== null && a.valor_apoderado !== undefined)
        )

        return (
          <div className="bg-pclr1 dark:bg-pdclr1 p-2 rounded-[1rem] border dark:border-pclr1 shadow-sm flex flex-col items-center">
            <span className="text-[1.25em] font-black uppercase tracking-widest text-pclr7 mb-2 block text-center">
              📊 Radar de Desarrollo
            </span>
            {!hasEvaluations ? (
              <p className="text-[0.9em] font-bold text-pclr7 italic py-10 text-center">
                Comienza a evaluar tus objetivos para ver tu progreso en el radar.
              </p>
            ) : (
              <div className="w-full h-64 md:h-80 max-w-md">
                <RadarChartLazy data={radarData} themePrimary={themePrimary} />
              </div>
            )}
          </div>
        )
      })()}

      {/* Buscador de Progresión */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
          <svg className="w-5 h-5 opacity-70 text-pclr7 dark:text-pdclr7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Buscar en mis ${termObj}... (ej. nudos, servicio, comunidad)`}
          className="w-full py-3.5 pl-14 pr-4 rounded-2xl border bg-pclr1 dark:bg-pdclr1 outline-none transition-all font-bold text-[0.95em] text-pclr4 dark:text-pdclr4 placeholder:text-pclr7"
          style={{ borderColor: themePrimary }}
        />
      </div>

      {/* Áreas de Desarrollo */}
      <div className="grid grid-cols-1 gap-2">
        {areas.map(area => {
          let areaObjs = objetivosDefault.filter(o => o.area_id === area.id)

          if (searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase()
            areaObjs = areaObjs.filter(o => (o.texto_infantil || o.texto_terminal || '').toLowerCase().includes(query))
          }

          const baseAreaObjs = objetivosDefault.filter(o => o.area_id === area.id)
          const totalAvance = avanceDefault.filter(a => a.estado === 'logrado' && baseAreaObjs.some(o => o.id === a.objetivo_id))
          const percentage = baseAreaObjs.length > 0 ? (totalAvance.length / baseAreaObjs.length) * 100 : 0

          if (searchQuery.trim() !== '' && areaObjs.length === 0) return null

          const isExpanded = expandedAreas.includes(area.id) || searchQuery.trim() !== ''

          const toggleArea = () => {
            if (searchQuery.trim() !== '') return
            if (expandedAreas.includes(area.id)) {
              setExpandedAreas(expandedAreas.filter(id => id !== area.id))
            } else {
              setExpandedAreas([...expandedAreas, area.id])
            }
          }

          return (
            <div key={area.id} className="space-y-2">
              <div onClick={toggleArea} className="flex items-center justify-between border-b-4 pb-2 cursor-pointer hover:opacity-80 transition-opacity" style={{ borderColor: `${themePrimary}44` }}>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-md overflow-hidden shrink-0 bg-pclr1 dark:bg-pdclr1" style={{ backgroundColor: `${themePrimary}` }}>
                    <img
                      src={`/images/progresion/${unitFolder}/area_${area.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.png`}
                      alt={area.nombre}
                      className="w-full h-full object-cover p-0.5"
                      onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                        const target = e.currentTarget
                        if (!target.src.includes('/manada/')) {
                          target.src = `/images/progresion/manada/area_${area.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.png`
                        }
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 p-1 rounded-2xl" style={{ backgroundColor: themePrimary }}>
                      <h3 className="font-bold uppercase text-[1.4em] tracking-tighter leading-none" style={{ color: themeSecondary }}>{area.nombre}</h3>
                    </div>
                    <p className="text-[0.8em] font-bold mt-[-1px] px-2 dark:text-pdclr4">{totalAvance.length} / {baseAreaObjs.length} {termObj}</p>
                  </div>
                </div>
                <div className="px-4 py-2 rounded-2xl shadow-md font-bold text-[1.2em]" style={{ backgroundColor: themePrimary, color: textOnPrimary }}>
                  {Math.round(percentage)}%
                </div>
              </div>

              {isExpanded && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in slide-in-from-top-4 duration-300 pt-2">
                  {areaObjs.map(obj => {
                    const dataAvance = avanceDefault.find(a => a.objetivo_id === obj.id)
                    const val = dataAvance?.valor
                    const valDirigente = dataAvance?.valor_dirigente
                    const valApoderado = dataAvance?.valor_apoderado
                    const isLogrado = dataAvance?.estado === 'logrado'
                    const isEnProceso = dataAvance?.estado === 'en_proceso'

                    return (
                      <div key={obj.id} className={`p-2 rounded-2xl border-2 flex flex-col justify-between shadow-md transition-all ${
                        isLogrado 
                          ? 'bg-emerald-50/20 dark:bg-emerald-950/20' 
                          : isEnProceso 
                            ? 'bg-blue-50/30 dark:bg-blue-950/20 ring-1 ring-blue-400/40' 
                            : 'bg-pclr1 dark:bg-pdclr1'
                      }`} style={{ borderColor: isLogrado ? '#22c55e' : isEnProceso ? '#3b82f6' : themePrimary }}>
                        <div className="space-y-2">
                          <p className="font-bold text-[0.9em] text-pclr4 dark:text-pdclr4 leading-tight text-center">{obj.texto_infantil || obj.texto_terminal}</p>

                          {/* Información de la Evaluación 360º */}
                          <div className="space-y-2">
                            {/* Estado de Validación */}
                            <div className="flex items-center gap-1.5 pb-1 border-b border-pclr13 dark:border-pdclr13">
                              <span className="text-[0.8em] font-black uppercase text-pclr7 block text-center">
                                Validación:
                              </span>
                              {isLogrado ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[0.8em] font-black uppercase tracking-wider">
                                  🏆 Logrado
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 text-[0.8em] font-black uppercase tracking-wider">
                                  ⏳ En Proceso
                                </span>
                              )}
                            </div>

                            {/* Tabla de Evaluaciones */}
                            <div className="space-y-1">
                              <span className="text-[0.9em] font-black uppercase text-pclr7 block">
                                Evaluación:
                              </span>
                              <div className="border border-pclr13 dark:border-pdclr13 rounded-2xl overflow-hidden bg-pclr3 dark:bg-pdclr3">
                                <div className="grid grid-cols-3 border-b border-pclr13 dark:border-pdclr13 text-[0.8em] font-black uppercase text-pclr7 bg-pclr3 dark:bg-pdclr3 text-center py-1.5 leading-none">
                                  <div>Propia</div>
                                  <div>Apoderada (o)</div>
                                  <div>Dirigente</div>
                                </div>
                                <div className="grid grid-cols-3 text-center py-1 items-center">
                                  <div className="flex justify-center" title={val !== undefined && val !== null ? `Propia: ${getEvalLabel(val, perfil.unidad_id ?? 0)}` : 'Sin evaluación'}>
                                    {val !== undefined && val !== null ? (
                                      <span className="w-6 h-6 rounded-full flex items-center justify-center font-black text-[0.8em] shadow-sm" style={{ backgroundColor: themePrimary, color: textOnPrimary }}>
                                        {val}
                                      </span>
                                    ) : (
                                      <span className="text-[0.8em] text-pclr7 italic font-medium">-</span>
                                    )}
                                  </div>
                                  <div className="flex justify-center border-l border-r border-pclr13 dark:border-pdclr13" title={valApoderado !== undefined && valApoderado !== null ? `Apoderado: ${getEvalLabel(valApoderado, perfil.unidad_id ?? 0)}` : 'Sin evaluación'}>
                                    {valApoderado !== undefined && valApoderado !== null ? (
                                      <span className="w-6 h-6 rounded-full flex items-center justify-center font-black text-pclr12 text-[0.8em] bg-pclr5 shadow-sm">
                                        {valApoderado}
                                      </span>
                                    ) : (
                                      <span className="text-[0.8em] text-pclr7 italic font-medium">-</span>
                                    )}
                                  </div>
                                  <div className="flex justify-center" title={valDirigente !== undefined && valDirigente !== null ? `Dirigente: ${getEvalLabel(valDirigente, perfil.unidad_id ?? 0)}` : 'Sin evaluación'}>
                                    {valDirigente !== undefined && valDirigente !== null ? (
                                      <span className="w-6 h-6 rounded-full flex items-center justify-center font-black text-pclr12 text-[0.8em] bg-pclr6 shadow-sm">
                                        {valDirigente}
                                      </span>
                                    ) : (
                                      <span className="text-[0.8em] text-pclr7 italic font-medium">-</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 justify-end items-center mt-2 pt-2 border-t border-pclr13 dark:border-pdclr13">
                          {isOwner && !inactive && (
                            <button
                              type="button"
                              onClick={() => {
                                if (onOpenEvalModal) {
                                  onOpenEvalModal(obj, val, 'self')
                                } else {
                                  handleSelfEvalValue(obj.id, val || 0)
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg text-[0.8em] font-bold uppercase transition-all shadow-sm hover:brightness-110 border border-pclr13 dark:border-pdclr13"
                              style={{ 
                                backgroundColor: themePrimary, 
                                color: isLightColor(themePrimary) ? '#1b1b1b' : (themeSecondary || '#ffffff') 
                              }}
                            >
                              {val !== undefined && val !== null ? '✏️ Corregir Autoevaluación' : '✨ Autoevaluar'}
                            </button>
                          )}

                          {isParent && (
                            <button
                              type="button"
                              onClick={() => {
                                if (onOpenEvalModal) {
                                  onOpenEvalModal(obj, valApoderado, 'parent')
                                } else {
                                  handleParentEvalValue(obj.id, valApoderado || 0)
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg text-[0.85em] font-bold uppercase transition-all shadow-sm hover:brightness-110 border border-pclr13 dark:border-pdclr13"
                              style={{ 
                                backgroundColor: themePrimary, 
                                color: isLightColor(themePrimary) ? '#1b1b1b' : (themeSecondary || '#ffffff') 
                              }}
                            >
                              {valApoderado !== undefined && valApoderado !== null ? '✏️ Nota Apoderado' : '✨ Evaluar'}
                            </button>
                          )}

                          {isLeader && (
                            <div className="flex gap-2 w-full justify-end flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  if (onOpenEvalModal) {
                                    onOpenEvalModal(obj, valDirigente, 'leader')
                                  } else {
                                    handleLeaderEvalValue(obj.id, valDirigente || 0)
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg text-[0.85em] font-bold uppercase transition-all hover:brightness-110 border border-pclr13 dark:border-pdclr13"
                                style={{ 
                                  backgroundColor: themePrimary, 
                                  color: isLightColor(themePrimary) ? '#1b1b1b' : (themeSecondary || '#ffffff') 
                                }}
                              >
                                {valDirigente !== undefined && valDirigente !== null ? '✏️ Nota Dirigente' : '✅ Evaluar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLeaderValidateDefault(obj.id, dataAvance?.estado || 'en_proceso')}
                                className="px-3 py-1.5 rounded-lg text-[0.8em] font-bold uppercase transition-all border border-pclr13 dark:border-pdclr13 hover:brightness-110"
                                style={{ 
                                  backgroundColor: themePrimary, 
                                  color: isLightColor(themePrimary) ? '#1b1b1b' : (themeSecondary || '#ffffff') 
                                }}
                              >
                                {isLogrado ? '🔓 Deshacer Logro' : '🏆 Marcar Logrado'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
})

export default ProgresionObjetivos
