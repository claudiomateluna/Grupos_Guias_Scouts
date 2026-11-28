'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { CicloPropuesta } from '@/types'
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-utils';

interface DashModReagendarProps {
  isOpen: boolean
  onClose: () => void
  propuesta: CicloPropuesta
  onSuccess: () => void
}

export default function DashModReagendar({ isOpen, onClose, propuesta, onSuccess }: DashModReagendarProps) {
  const [loading, setLoading] = useState(false)
  const [fecha, setFecha] = useState(propuesta.fecha_programada || '')

  const handleReagendar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fecha) { toast.warning('Debes seleccionar una fecha para la actividad.'); return; }

    setLoading(true)
    try {
      const { error } = await supabase
        .from('ciclo_propuestas')
        .update({ fecha_programada: fecha })
        .eq('id', propuesta.id)

      if (error) throw error
      toast.success('Actividad reagendada correctamente')
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error al reagendar: ' + getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen || !propuesta) return null

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[130] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-lg rounded-[3rem] p-8 shadow-2xl">
        <h2 className="text-2xl font-black font-display uppercase text-pclr4 dark:text-pdclr4 tracking-tighter mb-2">
          ðŸ“… Reagendar Actividad
        </h2>
        <p className="text-sm opacity-60 font-medium italic mb-6">
          Mover <strong>"{propuesta.titulo}"</strong> a una nueva fecha.
          {propuesta.fecha_programada && (
            <span className="block mt-1">Fecha actual: <strong>{propuesta.fecha_programada}</strong></span>
          )}
        </p>

        <form onSubmit={handleReagendar} className="space-y-6">
          <div className="space-y-1">
            <label className="text-[0.8em] font-black uppercase opacity-40 ml-4 tracking-widest">Nueva Fecha</label>
            <input 
              required
              type="date" 
              value={fecha}
              onChange={e => setFecha(e.target.value)}
              className="w-full p-4 rounded-2xl border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 font-bold"
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 py-4 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 font-black font-display uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-widest"
            >
              {loading ? 'âŒ› Guardando...' : 'âœ… Confirmar'}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-4 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr13 dark:hover:bg-pdclr13 rounded-2xl font-bold uppercase transition-all"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
