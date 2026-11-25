'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil } from '@/types'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/error-utils'

interface DashModPropuestaCrearProps {
  isOpen: boolean
  onClose: () => void
  perfil: Perfil
  cicloId: string
  unidadId?: number | null
  onSuccess: () => void
}

interface MiembroUnidad {
  id: string
  nombres: string
  apellidos: string
  rol_id?: number
}

export default function DashModPropuestaCrear({ isOpen, onClose, perfil, cicloId, unidadId, onSuccess }: DashModPropuestaCrearProps) {
  const [loading, setLoading] = useState(false)
  const [autorId, setAutorId] = useState<string>(perfil.id)
  const [miembros, setMiembros] = useState<MiembroUnidad[]>([])
  const [loadingMiembros, setLoadingMiembros] = useState(false)
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: ''
  })

  const targetUnidadId = unidadId ?? perfil?.unidad_id

  useEffect(() => {
    if (isOpen) {
      setAutorId(perfil.id)
      setFormData({ titulo: '', descripcion: '' })

      if (targetUnidadId) {
        const fetchMiembros = async () => {
          setLoadingMiembros(true)
          try {
            const { data, error } = await supabase
              .from('perfiles')
              .select('id, nombres, apellidos, rol_id')
              .eq('unidad_id', targetUnidadId)
              .neq('estado', 'inactivo')
              .order('nombres', { ascending: true })

            if (!error && data) {
              setMiembros(data)
            }
          } catch (err) {
            console.error('Error cargando miembros de unidad:', err)
          } finally {
            setLoadingMiembros(false)
          }
        }
        fetchMiembros()
      }
    }
  }, [isOpen, targetUnidadId, perfil.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.titulo.trim()) { 
      toast.warning('El título es obligatorio.')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.from('ciclo_propuestas').insert([{
        ...formData,
        ciclo_id: cicloId,
        autor_id: autorId || perfil.id
      }]).select().single()

      if (error) throw error
      
      toast.success('Idea propuesta con éxito')
      onSuccess()
      onClose()
      setFormData({ titulo: '', descripcion: '' })
      setAutorId(perfil.id)
    } catch (err: unknown) {
      toast.error('Error al guardar la idea: ' + getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-pclr2/80 dark:bg-pdclr2/80 backdrop-blur-md z-[130] flex items-center justify-center p-3 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-lg rounded-[2rem] p-5 shadow-2xl border border-pclr13 dark:border-pdclr13 space-y-5">
        <div className="flex justify-between items-center border-b border-pclr13/40 dark:border-pdclr13/40 pb-3">
          <h2 className="text-2xl font-black font-display uppercase text-pclr4 dark:text-pdclr4 tracking-tighter">
            💡 Proponer Actividad
          </h2>
          <button 
            type="button" 
            onClick={onClose}
            className="p-1 rounded-full text-pclr7 hover:text-pclr4 dark:hover:text-pdclr4 transition-colors text-lg"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ATRIBUIR IDEA / AUTOR */}
          <div className="space-y-1">
            <label className="text-[0.85em] font-black uppercase text-pclr7 dark:text-pdclr7 ml-2 tracking-wider flex items-center justify-between">
              <span>👤 Atribuir Propuesta a</span>
              <span className="text-[0.8em] font-medium lowercase opacity-75">
                {autorId === perfil.id ? '(Propuesta propia)' : '(Atribuida a otro miembro)'}
              </span>
            </label>
            <select
              value={autorId}
              onChange={(e) => setAutorId(e.target.value)}
              disabled={loadingMiembros}
              className="w-full p-3.5 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold text-[0.95em] focus:outline-none focus:ring-2 focus:ring-pclr6 cursor-pointer"
            >
              <option value={perfil.id}>
                ⭐️ {perfil.nombres} {perfil.apellidos} (Yo / Usuario actual)
              </option>
              {miembros.length > 0 && (
                <optgroup label="Miembros de la Unidad (NNJ y Dirigentes)">
                  {miembros
                    .filter((m) => m.id !== perfil.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nombres} {m.apellidos}
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[0.85em] font-black uppercase text-pclr7 dark:text-pdclr7 ml-2 tracking-wider">
              ¿Qué quieres hacer?
            </label>
            <input 
              required
              type="text" 
              value={formData.titulo}
              onChange={e => setFormData({...formData, titulo: e.target.value})}
              placeholder="Ej: Gran Juego de Rastreo..."
              className="w-full p-3.5 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold focus:outline-none focus:ring-2 focus:ring-pclr6"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[0.85em] font-black uppercase text-pclr7 dark:text-pdclr7 ml-2 tracking-wider">
              Descripción / Idea
            </label>
            <textarea 
              value={formData.descripcion}
              onChange={e => setFormData({...formData, descripcion: e.target.value})}
              placeholder="Cuéntanos un poco más de tu idea..."
              className="w-full p-3.5 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 font-bold h-28 focus:outline-none focus:ring-2 focus:ring-pclr6"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 py-3.5 bg-clr4 dark:bg-dclr4 text-white font-black font-display uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-widest text-[0.9em]"
            >
              {loading ? '⌛ Enviando...' : '📤 Subir Idea'}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="px-5 py-3.5 bg-pclr3 dark:bg-pdclr3 text-pclr7 hover:text-pclr4 dark:hover:text-pdclr4 rounded-2xl font-bold uppercase text-[0.85em] transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
