'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { CicloPropuesta } from '@/types'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/error-utils'

interface DashModAgendarProps {
  isOpen: boolean
  onClose: () => void
  propuesta: CicloPropuesta
  onSuccess: () => void
}

export default function DashModAgendar({ isOpen, onClose, propuesta, onSuccess }: DashModAgendarProps) {
  const [loading, setLoading] = useState(false)
  const [fecha, setFecha] = useState('')

  const handleAgendar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fecha) { toast.warning('Debes seleccionar una fecha para la actividad.'); return; }

    setLoading(true)
    try {
      const { error } = await supabase
        .from('ciclo_propuestas')
        .update({ seleccionada: true, fecha_programada: fecha })
        .eq('id', propuesta.id)

      if (error) throw error
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error al agendar: ' + getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen || !propuesta) return null

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-[130] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-lg rounded-[2.5rem] p-6 sm:p-8 shadow-2xl border border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-2xl font-black font-display uppercase tracking-tight text-pclr4 dark:text-pdclr4 flex items-center gap-2">
            <span>📅</span> Agendar Actividad
          </h2>
          <button 
            type="button" 
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-pclr3/60 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 flex items-center justify-center hover:bg-pclr3 dark:hover:bg-pdclr10 font-bold transition-all"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        <div className="mb-6 p-4 rounded-2xl bg-pclr3/50 dark:bg-pdclr3/50 border border-pclr13 dark:border-pdclr13 space-y-1.5">
          <p className="text-xs font-black uppercase tracking-wider text-pclr4 dark:text-pdclr4 opacity-60">Propuesta seleccionada:</p>
          <p className="text-base font-bold text-pclr4 dark:text-pdclr4 leading-snug">
            {propuesta.titulo}
          </p>
        </div>

        <form onSubmit={handleAgendar} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[0.85em] font-black uppercase tracking-wider text-pclr4 dark:text-pdclr4 opacity-80 block ml-1">
              ¿Cuándo se realizará?
            </label>
            <input 
              required
              type="date" 
              value={fecha}
              onChange={e => setFecha(e.target.value)}
              className="w-full p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3/60 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold text-base focus:ring-2 focus:ring-pclr10 dark:focus:ring-pdclr10 focus:outline-none transition-all [color-scheme:light] dark:[color-scheme:dark]"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 py-4 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-black font-display uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-wider text-sm sm:text-base border-none disabled:opacity-50"
            >
              {loading ? '⏳ Guardando...' : '✅ Aprobar y Agendar'}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr13 dark:hover:bg-pdclr10 rounded-2xl font-bold uppercase text-sm transition-all border border-pclr13 dark:border-pdclr13"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
