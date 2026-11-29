'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { getObjetivoTerm, EVAL_SCALE } from '@/lib/progression-utils'
import { UNIT_IDS } from '@/lib/unit-constants'
import { differenceInYears } from 'date-fns'
import type { Perfil, CicloPropuesta } from '@/types'
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-utils';

interface DashModEvaluarObjetivoProps {
  isOpen: boolean
  onClose: () => void
  perfil: Perfil
  propuesta: CicloPropuesta
  perfilNNJ?: Perfil
  cicloUnidadId?: number | null
  onSuccess?: () => void
}

export default function DashModEvaluarObjetivo({ isOpen, onClose, perfil, propuesta, perfilNNJ, cicloUnidadId, onSuccess }: DashModEvaluarObjetivoProps) {
  const [objetivos, setObjetivos] = useState<{ id: string; texto: string; area: string; unidad: string }[]>([])
  const [respuestas, setRespuestas] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // El sujeto de la evaluación (el NNJ)
  const targetNNJ = perfilNNJ || perfil
  const targetUnidadInicial = targetNNJ?.unidad_id ?? (targetNNJ as unknown as { unidades?: { id?: number } })?.unidades?.id ?? cicloUnidadId ?? null
  const term = getObjetivoTerm(targetUnidadInicial || 0)

  const fetchObjetivos = useCallback(async () => {
    setLoading(true)
    try {
      // 1. Determinar la unidad y etapa del NNJ
      let targetUnidadId = targetNNJ?.unidad_id ?? (targetNNJ as unknown as { unidades?: { id?: number } })?.unidades?.id ?? cicloUnidadId ?? null
      let targetEtapaId = targetNNJ?.progresion_etapa_id ?? null
      let targetBirthDate = targetNNJ?.fecha_nacimiento ?? null

      // Si falta unidad, etapa o fecha de nacimiento en el objeto local, consultar perfil completo en DB
      if ((!targetUnidadId || (!targetEtapaId && !targetBirthDate)) && targetNNJ?.id) {
        const { data: pData } = await supabase
          .from('perfiles')
          .select('unidad_id, progresion_etapa_id, fecha_nacimiento, unidades(id, nombre)')
          .eq('id', targetNNJ.id)
          .maybeSingle()
        if (pData) {
          if (!targetUnidadId) targetUnidadId = pData.unidad_id || (pData.unidades as unknown as { id?: number })?.id || null
          if (!targetEtapaId) targetEtapaId = pData.progresion_etapa_id
          if (!targetBirthDate) targetBirthDate = pData.fecha_nacimiento
        }
      }

      // Si aún no tenemos unidad_id pero la propuesta tiene ciclo_id, consultar el ciclo
      if (!targetUnidadId && propuesta?.ciclo_id) {
        const { data: cData } = await supabase
          .from('ciclos_unidades')
          .select('unidad_id')
          .eq('id', propuesta.ciclo_id)
          .maybeSingle()
        if (cData) targetUnidadId = cData.unidad_id
      }

      // 2. Determinar etapa y rango etáreo
      let etapaRango: string | null = null
      if (targetEtapaId) {
        const { data: stageData } = await supabase
          .from('progresion_etapas')
          .select('rango_edad, unidad_id')
          .eq('id', targetEtapaId)
          .maybeSingle()
        if (stageData) {
          etapaRango = stageData.rango_edad
          if (!targetUnidadId) targetUnidadId = stageData.unidad_id
        }
      } else if (targetUnidadId && targetBirthDate) {
        const birthDate = new Date(targetBirthDate)
        const age = differenceInYears(new Date(), birthDate)

        if (targetUnidadId === UNIT_IDS.MANADA) {
          etapaRango = age >= 9 ? "Infancia Tardía" : "Infancia Media"
        } else if (targetUnidadId === UNIT_IDS.COMPANIA || targetUnidadId === UNIT_IDS.TROPA) {
          etapaRango = age >= 13 ? "13 a 15 años" : "11 a 13 años"
        } else if (targetUnidadId === UNIT_IDS.AVANZADA) {
          etapaRango = "15 a 17 años"
        } else if (targetUnidadId === UNIT_IDS.CLAN) {
          etapaRango = "17 a 20 años"
        } else if (targetUnidadId === 6) { // Bandada
          etapaRango = age >= 9 ? "Infancia Tardía" : "Infancia Media"
        }
      }

      // 3. Los objetivos vienen en el metadata del artículo vinculado a la propuesta
      // Para actividades grupales de actas, buscar en acta_acuerdo_fichas en vez de ciclo_propuestas
      let rawObjs: { id: string; texto: string; area: string; unidad: string }[] = []

      if (propuesta.es_grupal_global) {
        // Actividad grupal de acta — buscar fichas vinculadas al acuerdo
        const { data: fichasData } = await supabase
          .from('acta_acuerdo_fichas')
          .select('articulo:articulos(metadata)')
          .eq('acuerdo_id', propuesta.id)
        
        if (fichasData) {
          for (const ficha of fichasData) {
            const metadata = (ficha as Record<string, unknown>)?.articulo as Record<string, unknown> | null
            const objs = metadata?.metadata as Record<string, unknown> | null
            const educativos = objs?.objetivos_educativos as { id: string; texto: string; area: string; unidad: string }[] | undefined
            if (educativos) rawObjs.push(...educativos)
          }
        }
      } else {
        // Propuesta normal del ciclo
        const { data, error } = await supabase
          .from('ciclo_propuestas')
          .select('articulo:articulos(metadata)')
          .eq('id', propuesta.id)
          .single()
        
        if (error) throw error

        const objs = (data as Record<string, unknown> | null)?.articulo as Record<string, unknown> | null
        const educativos = (objs?.metadata as Record<string, unknown> | null)?.objetivos_educativos as { id: string; texto: string; area: string; unidad: string }[] | undefined
        rawObjs = educativos || []
      }

      // 4. Filtrar estrictamente por la UNIDAD del NNJ (y refinar por etapa si aplica)
      let finalObjs: { id: string; texto: string; area: string; unidad: string }[] = []

      if (rawObjs.length > 0) {
        const { data: dbObjs } = await supabase
          .from('progresion_objetivos')
          .select('id, rango_edad, unidad_id')
          .in('id', rawObjs.map((o) => o.id))

        const UNIT_NAME_MAP: Record<number, string> = {
          1: 'manada',
          2: 'compania',
          3: 'tropa',
          4: 'avanzada',
          5: 'clan',
          6: 'bandada',
        }
        const normalizeStr = (str: string) =>
          str ? str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim() : ""
        const expectedUnitName = targetUnidadId && UNIT_NAME_MAP[targetUnidadId] ? normalizeStr(UNIT_NAME_MAP[targetUnidadId]) : ''

        // FILTRO 1 (OBLIGATORIO): Solo objetivos que pertenezcan a la UNIDAD del NNJ evaluado
        let unitFiltered = rawObjs
        if (targetUnidadId) {
          unitFiltered = rawObjs.filter((o) => {
            const dbObj = dbObjs?.find((d) => d.id === o.id)
            if (dbObj) {
              return dbObj.unidad_id === targetUnidadId
            }
            if (o.unidad && expectedUnitName) {
              return normalizeStr(o.unidad) === expectedUnitName
            }
            return false
          })
        }

        // FILTRO 2 (REFINAMIENTO POR ETAPA): Si el NNJ tiene etapa asignada o rango etáreo, y la actividad incluye objetivos de ese rango
        if (etapaRango && unitFiltered.length > 0) {
          const stageFiltered = unitFiltered.filter((o) => {
            const dbObj = dbObjs?.find((d) => d.id === o.id)
            return dbObj?.rango_edad === etapaRango
          })
          if (stageFiltered.length > 0) {
            unitFiltered = stageFiltered
          }
        }

        finalObjs = unitFiltered
      }

      setObjetivos(finalObjs)

      // 5. Buscar si ya existen respuestas previas de ESTE evaluador para ESTE NNJ
      const { data: existing } = await supabase
        .from('evaluacion_objetivos')
        .select('objetivo_texto, valor')
        .eq('perfil_id', targetNNJ.id)
        .eq('evaluador_id', perfil.id)
        .eq('propuesta_id', propuesta.id)

      const map: Record<string, number> = {}
      existing?.forEach(e => {
        map[e.objetivo_texto] = e.valor
      })
      setRespuestas(map)

    } catch (err: unknown) {
      console.error('Error fetching objetivos:', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [isOpen, propuesta?.id, propuesta?.ciclo_id, propuesta?.es_grupal_global, targetNNJ?.id, targetNNJ?.progresion_etapa_id, targetNNJ?.unidad_id, targetNNJ?.fecha_nacimiento, cicloUnidadId, perfil.id])

  useEffect(() => {
    if (isOpen && propuesta?.id) {
      fetchObjetivos()
    }
  }, [isOpen, propuesta?.id, fetchObjetivos])

  const handleSelect = (objTexto: string, area: string, valor: number) => {
    setRespuestas(prev => ({ ...prev, [objTexto]: valor }))
  }

  const guardarEvaluacion = async () => {
    if (objetivos.some(o => !respuestas[o.texto])) {
      toast.warning(`Por favor, evalúa todos los ${term}s antes de guardar.`)
      return
    }

    setSaving(true)
    try {
      const records = objetivos.map(o => ({
        perfil_id: targetNNJ.id,
        evaluador_id: perfil.id,
        propuesta_id: propuesta.id,
        area: o.area,
        objetivo_texto: o.texto,
        valor: respuestas[o.texto]
      }))

      const { error } = await supabase
        .from('evaluacion_objetivos')
        .upsert(records, { onConflict: 'perfil_id,evaluador_id,propuesta_id,objetivo_texto' })
      
      if (error) throw error

      toast.success('¡La evaluación ha sido guardada!')
      if (onSuccess) onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error al guardar: ' + getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-2 bg-pclr2/80 dark:bg-pdclr2/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-2xl rounded-[1.5rem] shadow-2xl overflow-hidden border border-pclr13 dark:border-pdclr13 animate-in zoom-in duration-300 flex flex-col max-h-[90vh]">
        
        <div className="p-4 sm:p-6 pb-3 space-y-1.5 border-b border-pclr13 dark:border-pdclr13">
          <span className="text-[0.85em] font-black uppercase tracking-wider text-pclr4/70 dark:text-pdclr4/70 block">
            {perfil.id === targetNNJ.id ? 'Autoevaluación' : `Evaluando a ${targetNNJ.nombres}`}
          </span>
          <h3 className="text-xl sm:text-2xl font-black uppercase text-pclr4 dark:text-pdclr4 leading-tight">
            {propuesta?.titulo}
          </h3>
          <p className="text-[0.9em] italic text-pclr4/70 dark:text-pdclr4/70">
            {perfil.id === targetNNJ.id 
              ? `Evalúa cuánto sientes que desarrollaste cada ${term} en esta actividad.`
              : `Evalúa el desarrollo de cada ${term} observado en el NNJ.`}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {loading ? (
            <div className="py-20 text-center animate-pulse uppercase font-black text-[0.85em] opacity-50 tracking-widest text-pclr4 dark:text-pdclr4">
              Identificando {term}s...
            </div>
          ) : (
            <>
              {objetivos.map((obj, idx) => (
                <div key={idx} className="space-y-3 p-4 bg-pclr2 dark:bg-pdclr2 rounded-2xl border border-pclr13 dark:border-pdclr13">
                  <div className="flex justify-between items-start gap-4">
                    <span className="px-3 py-1 bg-pclr1 dark:bg-pdclr1 rounded-full text-[0.8em] font-bold uppercase border border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4">
                      {obj.area}
                    </span>
                  </div>
                  <h4 className="text-[1.05em] font-bold text-pclr4 dark:text-pdclr4 leading-snug">
                    {obj.texto}
                  </h4>

                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {EVAL_SCALE.map((step) => {
                      const label = step.label.replace(/{term}/g, term)
                      const isSelected = respuestas[obj.texto] === step.value
                      
                      return (
                        <button
                          key={step.value}
                          type="button"
                          onClick={() => handleSelect(obj.texto, obj.area, step.value)}
                          className={`p-3 text-left text-[0.95em] rounded-xl border-2 transition-all flex items-center gap-3 ${
                            isSelected 
                              ? 'bg-pclr10 dark:bg-pdclr10 border-pclr14 dark:border-pdclr14 text-pclr12 dark:text-pdclr12 shadow-md scale-[1.01]' 
                              : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4 hover:border-pclr10/50 hover:bg-pclr3/50 dark:hover:bg-pdclr3/50'
                          }`}
                        >
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center font-black shrink-0 text-[0.9em] ${
                            isSelected 
                              ? 'bg-pclr12 text-pclr10 font-black shadow-sm' 
                              : 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13'
                          }`}>
                            {step.value}
                          </span>
                          <span className="font-semibold leading-snug">{label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
              {objetivos.length === 0 && (
                <div className="py-20 text-center opacity-60 italic text-pclr4 dark:text-pdclr4">
                  Esta actividad no tiene {term}s educativos vinculados.
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-4 sm:p-6 pt-4 border-t border-pclr13 dark:border-pdclr13 flex gap-3 bg-pclr3 dark:bg-pdclr3 shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 py-3.5 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 font-black uppercase rounded-2xl tracking-wider text-[0.9em] hover:bg-pclr2 dark:hover:bg-pdclr2 shadow-sm transition-all"
          >
            Después
          </button>
          <button 
            type="button"
            onClick={guardarEvaluacion}
            disabled={saving || loading || objetivos.length === 0}
            className="flex-[2] py-3.5 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 text-[0.9em] font-black uppercase rounded-2xl shadow-lg hover:brightness-110 active:scale-95 transition-all tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? '⌛ Guardando...' : '🚀 Finalizar Evaluación'}
          </button>
        </div>
      </div>
    </div>
  )
}
