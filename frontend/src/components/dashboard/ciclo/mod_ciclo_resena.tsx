'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Perfil, CicloPropuesta } from '@/types'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/error-utils'

interface DashModResenaProps {
  isOpen: boolean
  onClose: () => void
  propuesta: CicloPropuesta
  perfil: Perfil
  onSuccess?: () => void
}

export default function DashModResena({ isOpen, onClose, propuesta, perfil, onSuccess }: DashModResenaProps) {
  const [calificacion, setCalificacion] = useState(7)
  const [comentario, setComentario] = useState('')
  const [esAnonimo, setEsAnonimo] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const articuloId = propuesta?.articulo?.id || propuesta?.articulo_id

  useEffect(() => {
    if (!isOpen) {
      setLoading(false)
      return
    }

    if (articuloId && perfil?.id) {
      fetchResena()
    } else {
      setLoading(false)
      setCalificacion(7)
      setComentario('')
      setEsAnonimo(false)
    }
  }, [isOpen, articuloId, perfil?.id])

  const fetchResena = async () => {
    if (!articuloId || !perfil?.id) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('articulo_resenas')
        .select('*')
        .eq('articulo_id', articuloId)
        .eq('perfil_id', perfil.id)
        .maybeSingle()
      
      if (error) {
        console.warn('Error fetching resena previa:', error.message)
      }

      if (data) {
        setCalificacion(data.calificacion || 7)
        setComentario(data.comentario || '')
        setEsAnonimo(data.es_anonimo || false)
      } else {
        setCalificacion(7)
        setComentario('')
        setEsAnonimo(false)
      }
    } catch (err: unknown) {
      console.error('Error fetching resena:', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!articuloId) {
      toast.info('Esta actividad no tiene una ficha técnica vinculada para calificar.')
      return
    }
    if (!perfil?.id) {
      toast.error('No se pudo identificar tu sesión de usuario.')
      return
    }

    setSaving(true)
    try {
      // 1. Calcular EDAD exacta al momento de la reseña
      let age = null
      if (perfil?.fecha_nacimiento) {
        const birthDate = new Date(perfil.fecha_nacimiento)
        const today = new Date()
        age = today.getFullYear() - birthDate.getFullYear()
        const m = today.getMonth() - birthDate.getMonth()
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--
      }

      // 2. Determinar el NOMBRE DE UNIDAD / ROL SCOUT (Snapshot)
      const unit = (perfil?.unidades || {}) as Record<string, unknown>
      const unitNameRaw = String((unit.nombre || '') as string).toLowerCase()
      const isFem = perfil?.sexo === 'femenina'
      
      let unitLabel = 'Scout'
      if (unitNameRaw.includes('bandada')) unitLabel = 'Golondrina'
      else if (unitNameRaw.includes('manada')) unitLabel = isFem ? 'Lobata' : 'Lobato'
      else if (unitNameRaw.includes('compañía') || unitNameRaw.includes('compania')) unitLabel = 'Guía'
      else if (unitNameRaw.includes('tropa')) unitLabel = 'Scout'
      else if (unitNameRaw.includes('avanzada')) unitLabel = isFem ? 'Pionera' : 'Pionero'
      else if (unitNameRaw.includes('clan')) unitLabel = 'Caminante'

      // 3. Capturar Color y Logo de la Unidad (Snapshot)
      const coloresObj = (unit.colores || {}) as Record<string, unknown>
      const unitColor = String(coloresObj.primario || '#001558')
      const unitLogo = String(unit.logo_unidad_url || '') || null

      const { error } = await supabase
        .from('articulo_resenas')
        .upsert({
          articulo_id: articuloId,
          perfil_id: perfil.id,
          calificacion,
          comentario: comentario.trim() || null,
          es_anonimo: esAnonimo,
          edad_resena: age,
          unidad_resena: unitLabel,
          unidad_color_resena: unitColor,
          unidad_logo_resena: unitLogo
        }, { onConflict: 'articulo_id,perfil_id' })
      
      if (error) throw error

      toast.success('¡Gracias por tu reseña! Ayudará a otros scouts a conocer esta actividad.')
      if (onSuccess) onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error al guardar reseña: ' + getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-pclr2/80 dark:bg-pdclr2/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden border border-pclr13 dark:border-pdclr13 animate-in zoom-in duration-300">
        <div className="p-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="text-5xl block mb-2">⭐</span>
            <h2 className="text-2xl font-black uppercase text-pclr4 dark:text-pdclr4">Calificar Actividad</h2>
            <p className="text-[0.9em] text-pclr4/70 dark:text-pdclr4/70 italic">
              {propuesta?.titulo ? `«${propuesta.titulo}»` : 'Tu opinión aparecerá en la ficha pública'}
            </p>
          </div>

          {!articuloId ? (
            <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-sm space-y-2">
              <div className="flex items-center gap-2 font-black uppercase text-[0.85em] text-amber-700 dark:text-amber-400">
                <span className="text-lg">⚠️</span> Actividad sin ficha vinculada
              </div>
              <p className="text-[0.9em] leading-relaxed">
                Esta actividad no tiene una ficha técnica del catálogo asociada. Las reseñas públicas se publican en las fichas del catálogo para que toda la comunidad scout pueda orientarse con la experiencia de otras unidades.
              </p>
              <p className="text-[0.85em] opacity-80 italic">
                Para calificarla con estrellas y comentarios, vincula una ficha técnica a esta propuesta desde la fase de planeación.
              </p>
            </div>
          ) : loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-pclr4 dark:text-pdclr4">
              <div className="w-8 h-8 border-4 border-pclr5 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-black uppercase tracking-widest opacity-60">Cargando datos de reseña...</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2">
                <label className="text-[0.8em] font-black uppercase tracking-widest text-pclr4/70 dark:text-pdclr4/70 text-center">
                  ¿Qué nota le pones?
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCalificacion(num)}
                      className={`w-10 h-10 rounded-xl font-black transition-all flex items-center justify-center text-lg ${
                        calificacion >= num 
                          ? 'bg-pclr5 text-pclr12 shadow-md scale-105' 
                          : 'bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 hover:bg-pclr3/80 dark:hover:bg-pdclr10'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <span className="text-[0.9em] font-bold text-pclr5 uppercase mt-1">
                  {calificacion === 7 ? '¡Increíble!' : calificacion >= 5 ? 'Muy buena' : calificacion >= 4 ? 'Normal' : 'Se puede mejorar'}
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-[0.8em] font-black uppercase tracking-widest text-pclr4/70 dark:text-pdclr4/70">
                  Tu Comentario (Opcional)
                </label>
                <textarea
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  placeholder="Cuéntanos qué fue lo que más te gustó de esta actividad..."
                  className="w-full p-4 rounded-2xl border border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 placeholder:text-pclr4/40 dark:placeholder:text-pdclr4/40 font-medium min-h-[120px] text-[1em] focus:outline-none focus:ring-2 focus:ring-pclr5"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer group p-3 bg-pclr3 dark:bg-pdclr3 rounded-xl border border-pclr13 dark:border-pdclr13 text-pclr4 dark:text-pdclr4">
                <input 
                  type="checkbox" 
                  checked={esAnonimo} 
                  onChange={(e) => setEsAnonimo(e.target.checked)}
                  className="w-5 h-5 accent-clr5"
                />
                <span className="text-sm font-bold uppercase tracking-wide opacity-80 group-hover:opacity-100 transition-opacity">
                  Publicar de forma anónima
                </span>
              </label>
            </div>
          )}

          <div className="flex gap-4 pt-4 border-t border-pclr13 dark:border-pdclr13">
            <button
              type="button"
              onClick={onClose}
              className={`py-4 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 border border-pclr13 dark:border-pdclr13 font-black uppercase rounded-2xl tracking-widest text-[0.9em] hover:bg-pclr3/80 dark:hover:bg-pdclr10 transition-all ${
                !articuloId ? 'w-full shadow-md' : 'flex-1'
              }`}
            >
              {!articuloId ? 'Entendido / Cerrar' : 'Cerrar'}
            </button>
            {articuloId && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || loading}
                className="flex-[2] py-4 bg-pclr5 text-pclr12 font-black uppercase rounded-2xl tracking-widest text-[0.9em] shadow-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Guardando...' : loading ? 'Cargando...' : '💾 Publicar Reseña'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}