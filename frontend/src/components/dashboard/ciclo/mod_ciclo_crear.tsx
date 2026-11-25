'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil } from '@/types'
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-utils';

interface DashModCicloCrearProps {
  isOpen: boolean
  onClose: () => void
  perfil: Perfil
  unidadId?: number | null
  onSuccess: () => void
}

export default function DashModCicloCrear({ isOpen, onClose, perfil, unidadId, onSuccess }: DashModCicloCrearProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    nombre: '',
    enfasis: '',
    diagnostico: '',
    fecha_fin: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.from('ciclos_unidad').insert([{
        ...formData,
        unidad_id: unidadId ?? perfil.unidad_id,
        creado_por: perfil.id,
        fase_actual: 1
      }])

      if (error) throw error
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error: ' + getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[130] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-2xl rounded-[2rem] p-2 md:p-4 shadow-2xl overflow-y-auto max-h-[90vh]">
        <h2 className="text-3xl font-black font-display uppercase text-pclr6 tracking-tighter mb-8 border-b pb-4">
          ✨ Iniciar Nuevo Ciclo
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3 text-[1em]">
          <div className="space-y-1">
            <label className="text-[1em] font-black uppercase opacity-70 ml-4 tracking-widest text-pclr4 dark:text-pdclr4">Nombre del Ciclo</label>
            <input 
              required
              type="text" 
              value={formData.nombre}
              onChange={e => setFormData({...formData, nombre: e.target.value})}
              placeholder="Ej: Ciclo de Aventura Otoño 2026"
              className="w-full p-4 rounded-2xl border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold text-lg placeholder:text-pclr7/60 dark:placeholder:text-pdclr7/60"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[1em] font-black uppercase opacity-70 ml-4 tracking-widest text-pclr4 dark:text-pdclr4">Énfasis del Ciclo (La Frase Motivadora)</label>
            <input 
              required
              type="text" 
              value={formData.enfasis}
              onChange={e => setFormData({...formData, enfasis: e.target.value})}
              placeholder="Ej: ¡Tras la huella de Akela!"
              className="w-full p-4 rounded-2xl border-2 border-pclr8/40 dark:border-pdclr8/40 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold italic text-xl placeholder:text-pclr7/60 dark:placeholder:text-pdclr7/60 focus:outline-hidden focus:border-pclr8 dark:focus:border-pdclr8 transition-all"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[1em] font-black uppercase opacity-70 ml-4 tracking-widest text-pclr4 dark:text-pdclr4">Diagnóstico de la Unidad</label>
            <textarea 
              required
              value={formData.diagnostico}
              onChange={e => setFormData({...formData, diagnostico: e.target.value})}
              placeholder="¿Cómo está la unidad hoy? ¿Qué desafíos técnicos o espirituales tenemos?"
              className="w-full p-6 rounded-[2rem] border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold min-h-[150px] leading-relaxed italic placeholder:text-pclr7/60 dark:placeholder:text-pdclr7/60"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[1em] font-black uppercase opacity-70 ml-4 tracking-widest text-pclr4 dark:text-pdclr4">Fecha estimada de término</label>
            <input 
              type="date" 
              value={formData.fecha_fin}
              onChange={e => setFormData({...formData, fecha_fin: e.target.value})}
              className="w-full p-4 rounded-2xl border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold"
            />
          </div>

          <div className="flex gap-4 pt-6">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 py-5 bg-clr4 dark:bg-dclr4 text-white font-black font-display uppercase rounded-[1.5rem] shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-widest"
            >
              {loading ? '⌛ Iniciando...' : '🚀 Lanzar Ciclo de Programa'}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="px-8 py-5 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 hover:brightness-95 rounded-[1.5rem] font-bold uppercase tracking-widest transition-all"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
