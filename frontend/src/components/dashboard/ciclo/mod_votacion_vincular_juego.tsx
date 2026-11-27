'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { CicloUnidad } from '@/types'
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-utils';

interface DashModVincularJuegoProps {
  isOpen: boolean
  onClose: () => void
  cicloActivo: CicloUnidad | Record<string, unknown>
  onSuccess: () => void
}

interface JuegoListItem {
  id: string
  titulo: string
  extracto?: string | null
  imagen_destacada?: string | null
}

export default function DashModVincularJuego({ isOpen, onClose, cicloActivo, onSuccess }: DashModVincularJuegoProps) {
  const [juegos, setJuegos] = useState<JuegoListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedJuegoId, setSelectedJuegoId] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      fetchJuegos()
      setSelectedJuegoId((cicloActivo as Record<string, unknown>).articulo_juego_id as string || null)
    }
  }, [isOpen])

  const fetchJuegos = async () => {
    setLoading(true)
    try {
      const { data: catJd } = await supabase
        .from('categorias')
        .select('id')
        .eq('slug', 'juegos-democraticos')
        .maybeSingle()
      const targetCatId = catJd?.id || 8

      const { data: relaciones } = await supabase
        .from('articulo_categorias')
        .select('articulo_id')
        .eq('categoria_id', targetCatId)
        
      if (relaciones && relaciones.length > 0) {
        const articleIds = relaciones.map(r => r.articulo_id)
        
        const { data: arts } = await supabase
          .from('articulos')
          .select('id, titulo, extracto, imagen_destacada')
          .in('id', articleIds)
          .eq('estado', 'publicado')
          .order('created_at', { ascending: false })
          
        setJuegos(arts || [])
      } else {
        setJuegos([])
      }
    } catch (err) {
      console.error('Error fetching juegos democráticos:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleVincular = async () => {
    if (!selectedJuegoId) { toast.error('Selecciona un juego democrático de la lista.'); return; }
    
    setSaving(true)
    try {
      const { error } = await supabase
        .from('ciclos_unidad')
        .update({ articulo_juego_id: selectedJuegoId })
        .eq('id', (cicloActivo as Record<string, unknown>).id as string)
        
      if (error) throw error
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error('Error al vincular: ' + getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDesvincular = async () => {
    if (!confirm('¿Seguro que deseas desvincular el juego actual?')) return
    
    setSaving(true)
    try {
      const { error } = await supabase
        .from('ciclos_unidad')
        .update({ articulo_juego_id: null })
        .eq('id', (cicloActivo as Record<string, unknown>).id as string)
        
      if (error) throw error
      setSelectedJuegoId(null)
      onSuccess()
    } catch (err: unknown) {
      toast.error('Error al desvincular: ' + getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-md z-[130] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-4xl rounded-[3rem] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="flex justify-between items-start mb-8 border-b dark:border-pdclr13 pb-4">
          <div>
            <h2 className="text-3xl font-black font-display uppercase text-pclr6 tracking-tighter">
              🗳️ Vincular Juego Democrático
            </h2>
            <p className="text-sm opacity-60 font-medium italic mt-2">
              Selecciona una dinámica de la biblioteca para guiar la votación de propuestas.
            </p>
          </div>
          <button onClick={onClose} className="text-2xl opacity-40 hover:opacity-100 transition-all">✕</button>
        </div>

        <div className="space-y-6">
          <div className="flex justify-between items-center bg-pclr10 dark:bg-pdclr10 p-4 rounded-2xl border border-pclr14 dark:border-pdclr14">
            <p className="text-sm font-bold text-pclr4 dark:text-pdclr4">
              ¿No encuentras el juego ideal?
            </p>
            <a 
              href="/blog/crear" 
              target="_blank"
              className="px-6 py-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 text-xs font-black uppercase rounded-xl hover:bg-pclr10 transition-all shadow-md tracking-widest"
            >
              ✍️ Redactar Nuevo Juego
            </a>
          </div>

          {loading ? (
            <div className="py-20 text-center animate-pulse uppercase tracking-widest text-[0.8em]">Buscando dinámicas...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {juegos.length > 0 ? (
                juegos.map(juego => (
                  <div 
                    key={juego.id}
                    onClick={() => setSelectedJuegoId(juego.id)}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-4 ${
                      selectedJuegoId === juego.id 
                        ? 'border-pclr6 bg-pclr6 shadow-md scale-[1.02]' 
                        : 'border-pclr13 dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 hover:border-pclr6'
                    }`}
                  >
                    <div className="flex gap-4">
                      {juego.imagen_destacada ? (
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                          <img src={juego.imagen_destacada} className="w-full h-full object-cover" alt={juego.titulo} />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-pclr3 dark:bg-pdclr3 flex items-center justify-center shrink-0">
                          <span className="text-2xl">🎲</span>
                        </div>
                      )}
                      <div>
                        <h4 className="font-black uppercase text-sm leading-tight text-pclr4 dark:text-pdclr4">{juego.titulo}</h4>
                        <p className="text-[0.8em] opacity-60 italic line-clamp-2 mt-1">{juego.extracto}</p>
                      </div>
                    </div>
                    {selectedJuegoId === juego.id && (
                      <div className="text-center mt-2">
                        <span className="px-3 py-1 bg-pclr6 text-pclr12 text-[9px] font-black uppercase rounded-full tracking-widest shadow-sm">
                          Seleccionado
                        </span>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-20 text-center border-4 border-dashed rounded-[2rem] opacity-30">
                  <span className="text-5xl block mb-4">📚</span>
                  <p className="text-xl font-black uppercase">No hay juegos democráticos en la biblioteca</p>
                  <p className="font-medium italic">Debes crear uno primero en el módulo de Artículos.</p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-4 pt-6 border-t dark:border-pdclr13">
            <button 
              type="button" 
              onClick={handleVincular}
              disabled={saving || !selectedJuegoId || selectedJuegoId === (cicloActivo as Record<string, unknown>).articulo_juego_id}
              className="flex-1 py-5 bg-pclr6 text-pclr12 font-black font-display uppercase rounded-[1.5rem] shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-widest disabled:opacity-50"
            >
              {saving ? '⌛ Guardando...' : '🔗 Vincular al Ciclo'}
            </button>
            {!!(cicloActivo as Record<string, unknown>).articulo_juego_id && (
              <button 
                type="button" 
                onClick={handleDesvincular}
                disabled={saving}
                className="px-6 py-5 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 hover:brightness-110 rounded-[1.5rem] font-black uppercase tracking-widest transition-all shadow-sm disabled:opacity-50"
                title="Desvincular juego actual"
              >
                🗑️
              </button>
            )}
            <button 
              type="button" 
              onClick={onClose}
              className="px-8 py-5 bg-pclr3 dark:bg-pdclr3 text-pclr7 rounded-[1.5rem] font-bold uppercase tracking-widest"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
