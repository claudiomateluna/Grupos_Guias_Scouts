'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import DashCiclo from './sp_ciclo_activo'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface DashCiclosOtrosProps {
  perfil: any
}

export default function DashCiclosOtros({ perfil }: DashCiclosOtrosProps) {
  const [ciclos, setCiclos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCicloId, setSelectedCicloId] = useState<string | null>(null)

  useEffect(() => {
    const fetchCiclos = async () => {
      setLoading(true)
      try {
        let query = supabase
          .from('ciclos_unidad')
          .select('id, nombre, fase_actual, diagnostico, enfasis, created_at, unidad_id, unidades(id, nombre, colores)')
          .eq('estado', 'activo')

        // Excluir todas las unidades asignadas al usuario

        const { data, error } = await query.order('created_at', { ascending: false })

        if (error) throw error
        const myUnitIds = new Set<number>()
        if (perfil?.unidad_id) myUnitIds.add(Number(perfil.unidad_id))
        perfil?.perfiles_unidades?.forEach((pu: any) => myUnitIds.add(Number(pu.unidad_id)))
        const filtered = (data || []).filter((c: any) => {
          const uId = c.unidad_id || c.unidades?.id
          return !uId || !myUnitIds.has(Number(uId))
        })
        setCiclos(filtered)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (perfil) {
      fetchCiclos()
    }
  }, [perfil])

  if (selectedCicloId) {
    return (
      <div className="space-y-4 animate-in fade-in zoom-in-95 duration-300">
        <button 
          onClick={() => setSelectedCicloId(null)}
          className="flex items-center gap-2 px-6 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr7 font-black uppercase rounded-2xl hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 transition-all tracking-widest text-xs"
        >
          <span>❮</span> Volver a Otros Ciclos
        </button>
        <DashCiclo perfil={perfil} cicloIdOverride={selectedCicloId} readOnlyOverride={true} />
      </div>
    )
  }

  if (loading) {
    return <div className="p-20 text-center animate-pulse uppercase tracking-widest text-[0.8em]">Buscando Ciclos en otras Ramas...</div>
  }

  if (ciclos.length === 0) {
    return (
      <div className="py-20 text-center border-4 border-dashed border-pclr13 dark:border-pdclr13 rounded-[2rem] space-y-4 opacity-40">
        <span className="text-6xl block">🏕️</span>
        <h3 className="text-xl font-black uppercase tracking-widest">No hay otros ciclos activos</h3>
        <p className="font-medium italic">Las demás unidades aún no han iniciado su aventura.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
      {ciclos.map(ciclo => {
        const unitColor = ciclo.unidades?.colores?.primario || '#001558'
        return (
          <div 
            key={ciclo.id}
            onClick={() => setSelectedCicloId(ciclo.id)}
            className="group cursor-pointer p-6 rounded-[2rem] bg-pclr1 dark:bg-pdclr1 border-2 border-pclr13 dark:border-pdclr13 shadow-sm hover:shadow-xl hover:border-transparent transition-all overflow-hidden relative flex flex-col justify-between min-h-[220px]"
          >
            <div className="absolute top-0 right-0 w-32 h-32 opacity-10 rounded-bl-[100%] transition-all group-hover:scale-110" style={{ backgroundColor: unitColor }} />
            
            <div className="space-y-2 relative z-10">
              <span 
                className="px-3 py-1 text-[1em] font-black uppercase rounded-md tracking-widest text-pclr12"
                style={{ backgroundColor: unitColor }}
              >
                {ciclo.unidades?.nombre} • Fase {ciclo.fase_actual}
              </span>
              <h4 className="text-2xl font-black font-display uppercase tracking-tight text-pclr4 dark:text-pdclr4 group-hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 transition-colors">
                {ciclo.nombre}
              </h4>
              <p className="text-normal opacity-60 italic font-medium line-clamp-3">
                "{ciclo.enfasis || ciclo.diagnostico}"
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-pclr13 dark:border-pdclr13 flex justify-between items-center relative z-10">
              <span className="text-[0.9em] font-bold uppercase tracking-widest opacity-40">
                Iniciado en {format(new Date(ciclo.created_at), 'MMMM yyyy', { locale: es })}
              </span>
              <span 
                className="text-[0.9em] font-black uppercase tracking-widest group-hover:translate-x-2 transition-transform"
                style={{ color: unitColor }}
              >
                Ver Ciclo ❯
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
