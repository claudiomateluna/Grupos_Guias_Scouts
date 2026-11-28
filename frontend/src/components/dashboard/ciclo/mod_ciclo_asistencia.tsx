'use client'

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { getRoleIds } from '@/lib/roles'
import type { Perfil, CicloPropuesta, CicloUnidad } from '@/types'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/error-utils'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface DashModAsistenciaProps {
  isOpen: boolean
  onClose: () => void
  propuesta: CicloPropuesta
  perfil: Perfil
  cicloActivo?: CicloUnidad | null
  onSuccess?: () => void
}

interface NnjListItem {
  id: string
  nombres: string
  apellidos: string
}

function formatLocalDateStr(dateStr: string | null | undefined): string {
  if (!dateStr || typeof dateStr !== 'string') return ''
  const parts = dateStr.split('-')
  if (parts.length < 3) return dateStr
  const [y, m, d] = parts.map(Number)
  const date = new Date(y, m - 1, d)
  return format(date, "EEEE d 'de' MMMM, yyyy", { locale: es })
}

export default function DashModAsistencia({ isOpen, onClose, propuesta, perfil, cicloActivo, onSuccess }: DashModAsistenciaProps) {
  const [nnjList, setNnjList] = useState<NnjListItem[]>([])
  const [asistencia, setAsistencia] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Usamos el id de la unidad del ciclo, o si no, el del perfil (por seguridad)
  const targetUnidadId = cicloActivo?.unidad_id || perfil?.unidad_id

  useEffect(() => {
    if (isOpen && targetUnidadId && propuesta?.id) {
      fetchData()
    }
  }, [isOpen, targetUnidadId, propuesta?.id])

  const fetchData = async () => {
    setLoading(true)
    try {
      // 1. Obtener todos los NNJ de la unidad del ciclo (Rol 4 = Beneficiario)
      const { data: users, error: uError } = await supabase
        .from('perfiles')
        .select('id, nombres, apellidos')
        .eq('unidad_id', targetUnidadId)
        .in('rol_id', getRoleIds('nnj'))
        .neq('estado', 'inactivo')
        .order('apellidos', { ascending: true })
      
      if (uError) throw uError

      // 2. Obtener asistencia ya guardada para esta actividad
      const { data: saved, error: sError } = await supabase
        .from('asistencia_actividades')
        .select('perfil_id, asistio')
        .eq('propuesta_id', propuesta.id)
      
      if (sError) throw sError

      const attendanceMap: Record<string, boolean> = {}
      users?.forEach(u => {
        const record = saved?.find(s => s.perfil_id === u.id)
        attendanceMap[u.id] = record ? record.asistio : false
      })

      setNnjList(users || [])
      setAsistencia(attendanceMap)
    } catch (err: unknown) {
      console.error('Error fetching attendance data:', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const toggleAsistencia = (id: string) => {
    setAsistencia(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const marcarTodos = (valor: boolean) => {
    const updated: Record<string, boolean> = {}
    nnjList.forEach(u => {
      updated[u.id] = valor
    })
    setAsistencia(updated)
  }

  const guardarAsistencia = async () => {
    setSaving(true)
    try {
      const records = nnjList.map(u => ({
        propuesta_id: propuesta.id,
        perfil_id: u.id,
        asistio: asistencia[u.id] || false
      }))

      const { error } = await supabase
        .from('asistencia_actividades')
        .upsert(records, { onConflict: 'propuesta_id,perfil_id' })
      
      if (error) throw error

      toast.success('Asistencia guardada correctamente.')
      if (onSuccess) onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error al guardar asistencia: ' + getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const presentesCount = useMemo(() => {
    return Object.values(asistencia).filter(Boolean).length
  }, [asistencia])

  if (!isOpen) return null

  const fechaFormateada = formatLocalDateStr(propuesta?.fecha_programada)

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Encabezado */}
        <div className="p-6 pb-4 space-y-2 border-b border-pclr13 dark:border-pdclr13 bg-pclr3/30 dark:bg-pdclr3/30">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.85em] font-black uppercase tracking-[0.2em] text-pclr4 dark:text-pdclr4 opacity-70">
              👥 Registro de Asistencia
            </span>
            <button 
              type="button" 
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-pclr3/60 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 flex items-center justify-center hover:bg-pclr3 dark:hover:bg-pdclr10 font-bold transition-all"
              aria-label="Cerrar modal"
            >
              ✕
            </button>
          </div>
          <h3 className="text-2xl font-black uppercase text-pclr4 dark:text-pdclr4 leading-tight">
            {propuesta?.titulo}
          </h3>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-xs font-bold text-pclr4 dark:text-pdclr4 opacity-75 capitalize">
              📅 {fechaFormateada || propuesta?.fecha_programada || 'Fecha no definida'}
            </p>
            <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              {presentesCount} / {nnjList.length} Presentes
            </span>
          </div>

          {/* Botones de acción rápida: Marcar todos / Ninguno */}
          {nnjList.length > 0 && !loading && (
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => marcarTodos(true)}
                className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr3 dark:hover:bg-pdclr10 border border-pclr13 dark:border-pdclr13 transition-all"
              >
                ✓ Marcar todos presentes
              </button>
              <button
                type="button"
                onClick={() => marcarTodos(false)}
                className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-xl bg-pclr3/70 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr3 dark:hover:bg-pdclr10 border border-pclr13 dark:border-pdclr13 transition-all"
              >
                ✗ Desmarcar todos
              </button>
            </div>
          )}
        </div>

        {/* Lista de beneficiarios */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
          {loading ? (
            <div className="py-12 text-center animate-pulse uppercase font-black text-xs text-pclr4 dark:text-pdclr4 opacity-60">
              Cargando lista de NNJ...
            </div>
          ) : (
            <div className="space-y-2.5">
              {nnjList.map((nnj) => {
                const asistio = !!asistencia[nnj.id]
                return (
                  <div 
                    key={nnj.id}
                    onClick={() => toggleAsistencia(nnj.id)}
                    className={`p-3 sm:p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                      asistio 
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-500/80 dark:border-emerald-500/60 shadow-sm' 
                        : 'bg-pclr1 dark:bg-pdclr1 border-pclr13 dark:border-pdclr13 hover:border-pclr10/40 dark:hover:border-pdclr10/40'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center font-black text-sm tracking-tighter transition-all shrink-0 ${
                        asistio 
                          ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950 shadow-sm' 
                          : 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13'
                      }`}>
                        {nnj.nombres?.[0] || '?'}{nnj.apellidos?.[0] || '?'}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-[0.95em] font-bold uppercase truncate ${
                          asistio ? 'text-emerald-950 dark:text-emerald-100' : 'text-pclr4 dark:text-pdclr4'
                        }`}>
                          {nnj.nombres} {nnj.apellidos}
                        </p>
                        <div className="pt-0.5">
                          {asistio ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[0.75em] font-black uppercase tracking-wider bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950">
                              Presente
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[0.75em] font-black uppercase tracking-wider bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                              Ausente
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ml-3 ${
                      asistio 
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' 
                        : 'border-pclr13 dark:border-pdclr13 bg-transparent text-transparent'
                    }`}>
                      <span className="text-xs font-black">✓</span>
                    </div>
                  </div>
                )
              })}
              {nnjList.length === 0 && (
                <div className="py-12 text-center text-pclr4 dark:text-pdclr4 opacity-60 italic text-sm">
                  No hay NNJ registrados en esta unidad.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer con botones */}
        <div className="p-4 sm:p-6 border-t border-pclr13 dark:border-pdclr13 flex gap-3 bg-pclr3/30 dark:bg-pdclr3/30">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 py-3.5 sm:py-4 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr13 dark:hover:bg-pdclr10 border border-pclr13 dark:border-pdclr13 rounded-2xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all"
          >
            Cancelar
          </button>
          <button 
            type="button"
            onClick={guardarAsistencia}
            disabled={saving || loading}
            className="flex-[2] py-3.5 sm:py-4 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-emerald-950 text-xs sm:text-sm font-black uppercase rounded-2xl shadow-xl hover:scale-[1.02] active:scale-95 transition-all tracking-wider disabled:opacity-50 border-none flex items-center justify-center gap-2"
          >
            {saving ? '⏳ Guardando...' : '💾 Guardar Asistencia'}
          </button>
        </div>
      </div>
    </div>
  )
}
