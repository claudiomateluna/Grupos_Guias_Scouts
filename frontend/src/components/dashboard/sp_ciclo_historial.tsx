'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { isAdmin } from '@/lib/roles'
import type { Perfil } from '@/types'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import DashCiclo from './sp_ciclo_activo'
import { toast } from 'sonner'

interface DashCicloHistorialProps {
  perfil: Perfil
  unidadId?: number | null
}

export default function DashCicloHistorial({ perfil, unidadId }: DashCicloHistorialProps) {
  const [ciclos, setCiclos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [cicloSeleccionado, setCicloSeleccionado] = useState<any>(null)

  const fetchCiclos = async () => {
    if (!perfil) return
    setLoading(true)
    try {
      let query = supabase
        .from('ciclos_unidad')
        .select('*, unidades(nombre, colores)')
        .eq('estado', 'cerrado')

      const targetUnidadId = unidadId ?? perfil.unidad_id
      if (!isAdmin(perfil)) {
        if (targetUnidadId) {
          query = query.eq('unidad_id', targetUnidadId)
        } else {
          // Si no tiene unidad y no es admin, no ve nada
          setCiclos([])
          setLoading(false)
          return
        }
      }

      const { data, error } = await query.order('fecha_fin', { ascending: false })
      
      if (error) throw error
      setCiclos(data || [])
    } catch (err: any) {
      console.error('Error fetching historial:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCiclos()
  }, [unidadId, perfil?.unidad_id, perfil?.rol_id])

  const handleEliminarCiclo = async (e: React.MouseEvent, c: any) => {
    e.stopPropagation()
    const confirmMessage = `¿Seguro que deseas eliminar el ciclo "${c.nombre}"? Se borrarán de forma permanente todas las propuestas, votos y asistencias asociadas. Esta acción es irreversible.`
    if (!confirm(confirmMessage)) return

    try {
      const { error } = await supabase
        .from('ciclos_unidad')
        .delete()
        .eq('id', c.id)

      if (error) throw error

      toast.success('Ciclo histórico eliminado correctamente.')
      if (cicloSeleccionado?.id === c.id) {
        setCicloSeleccionado(null)
      }
      fetchCiclos()
    } catch (err: any) {
      toast.error('Error al eliminar el ciclo: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="p-20 text-center animate-pulse uppercase font-black text-[0.85em] tracking-widest text-pclr4/70 dark:text-pdclr4/70">
        Cargando Memoria Scout...
      </div>
    )
  }

  if (cicloSeleccionado) {
    const canDelete = isAdmin(perfil) || cicloSeleccionado.creado_por === perfil?.id

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <button 
            onClick={() => setCicloSeleccionado(null)}
            className="flex items-center gap-2 text-[0.85em] font-black uppercase tracking-widest text-pclr4 dark:text-pdclr4 hover:text-pclr8 dark:hover:text-pdclr8 hover:scale-105 transition-all"
          >
            ❮ Volver al Historial
          </button>
          {canDelete && (
            <button
              onClick={(e) => handleEliminarCiclo(e, cicloSeleccionado)}
              className="px-5 py-2.5 bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950/60 dark:hover:bg-red-900/60 dark:text-red-300 border border-red-300 dark:border-red-800 rounded-xl transition-all shadow-sm text-[0.8em] font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              🗑️ Eliminar este Ciclo
            </button>
          )}
        </div>
        
        <div className="bg-pclr8/10 dark:bg-pdclr8/20 p-4 rounded-2xl border-2 border-pclr8/30 dark:border-pdclr8/40 text-center">
          <p className="text-[0.85em] font-black uppercase text-pclr8 dark:text-pdclr8 tracking-wider">
            📜 Estás viendo un Ciclo Histórico (Solo Lectura)
          </p>
        </div>
        
        <DashCiclo perfil={perfil} cicloIdOverride={cicloSeleccionado.id} readOnlyOverride={true} />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-6">
      <div className="text-center space-y-2">
        <span className="text-[0.8em] font-black uppercase tracking-[0.3em] text-pclr8 dark:text-pdclr8">Memoria Institucional</span>
        <h2 className="text-3xl md:text-5xl font-black font-display uppercase tracking-tighter leading-none text-pclr4 dark:text-pdclr4">
          Historial de Ciclos
        </h2>
        <p className="text-sm italic font-medium text-pclr4/70 dark:text-pdclr4/70 max-w-xl mx-auto">
          Explora las aventuras pasadas, los objetivos logrados y el crecimiento de la unidad a través del tiempo.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
        {ciclos.map((c) => {
          const canDelete = isAdmin(perfil) || c.creado_por === perfil?.id
          const uColor = c.unidades?.colores?.primario || '#cb3327'
          return (
            <div 
              key={c.id} 
              onClick={() => setCicloSeleccionado(c)}
              className="group cursor-pointer bg-pclr1 dark:bg-pdclr1 rounded-[2.5rem] border-2 border-pclr13 dark:border-pdclr13 hover:border-pclr8 dark:hover:border-pdclr8 p-8 shadow-sm hover:shadow-xl transition-all relative overflow-hidden flex flex-col justify-between min-h-[250px]"
            >
              <div className="absolute -right-4 -bottom-4 opacity-5 dark:opacity-10 group-hover:scale-110 group-hover:rotate-12 transition-all">
                <span className="text-8xl">📜</span>
              </div>

              <div className="space-y-4 relative z-10 flex-1">
                <div className="space-y-1">
                  <span className="text-[0.8em] font-bold uppercase text-pclr4/60 dark:text-pdclr4/60 tracking-widest block">
                    {c.unidades?.nombre} • {c.fecha_inicio ? format(new Date(c.fecha_inicio), 'MMMM yyyy', { locale: es }) : 'Sin fecha'}
                  </span>
                  <h3 className="text-xl font-bold uppercase text-pclr4 dark:text-pdclr4 leading-tight group-hover:text-pclr8 dark:group-hover:text-pdclr8 transition-colors">
                    {c.nombre}
                  </h3>
                </div>

                <div className="p-4 bg-pclr3 dark:bg-pdclr3 rounded-2xl border-l-4" style={{ borderLeftColor: uColor }}>
                  <p className="text-[0.9em] italic text-pclr4/90 dark:text-pdclr4/90 line-clamp-2">
                    &ldquo;{c.enfasis}&rdquo;
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-pclr13 dark:border-pdclr13 flex justify-between items-center relative z-10 mt-4">
                <span className="text-[0.8em] font-black uppercase text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-3 py-1 rounded-full">
                  Finalizado
                </span>
                <div className="flex items-center gap-3">
                  {canDelete && (
                    <button
                      onClick={(e) => handleEliminarCiclo(e, c)}
                      className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950/60 dark:hover:bg-red-900/60 dark:text-red-300 border border-red-300 dark:border-red-800 rounded-lg transition-all text-[0.8em] font-bold flex items-center gap-1"
                      title="Eliminar ciclo del historial"
                    >
                      🗑️ Borrar
                    </button>
                  )}
                  <span className="text-[0.8em] font-black uppercase text-pclr4/70 dark:text-pdclr4/70 group-hover:text-pclr8 dark:group-hover:text-pdclr8 transition-colors flex items-center gap-1">
                    Ver ➜
                  </span>
                </div>
              </div>
            </div>
          )
        })}

        {ciclos.length === 0 && (
          <div className="col-span-full py-24 text-center border-4 border-dashed border-pclr13 dark:border-pdclr13 bg-pclr2/50 dark:bg-pdclr2/50 rounded-[3rem] space-y-4">
            <span className="text-5xl block opacity-60">📭</span>
            <p className="font-bold uppercase tracking-widest text-[0.9em] text-pclr4/80 dark:text-pdclr4/80">
              Aún no hay ciclos cerrados en el historial.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
