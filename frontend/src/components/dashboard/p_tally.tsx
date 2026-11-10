'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { getBitacoraName, getBitacoraDescription } from '@/lib/bitacora-utils'
import { isAdmin, isInactive } from '@/lib/roles'

const PAGE_SIZE = 12

interface DashTallyProps {
  perfil: any
  unidadId?: number | null
  refreshKey?: number
  onNuevaEntrada: () => void
  onEditEntrada: (entrada: any) => void
  onVerEntrada: (entrada: any) => void
  onDelete: (id: string) => void
}

export default function DashTally({ perfil, unidadId, refreshKey = 0, onNuevaEntrada, onEditEntrada, onVerEntrada, onDelete }: DashTallyProps) {
  const [bitacoras, setBitacoras] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [totalCount, setTotalCount] = useState(0)
  
  const targetUnidadId = unidadId || perfil?.unidad_id
  const unitName = getBitacoraName(targetUnidadId)
  const unitDesc = getBitacoraDescription(targetUnidadId)
  const unitColor = perfil?.unidades?.colores?.primario || '#001558'
  const inactive = isInactive(perfil)

  const fetchBitacoras = async (offset = 0, append = false) => {
    if (offset === 0) setLoading(true)
    else setLoadingMore(true)
    
    try {
      const from = offset
      const to = offset + PAGE_SIZE - 1

      let query = supabase
        .from('bitacoras_unidad')
        .select('*, autor:perfiles(nombres, apellidos)', { count: 'exact' })

      if (targetUnidadId) {
        query = query.eq('unidad_id', targetUnidadId)
      }

      const { data, error, count } = await query
        .order('fecha_suceso', { ascending: false })
        .range(from, to)
      
      if (error) throw error

      const newItems = data || []
      if (append) {
        setBitacoras(prev => [...prev, ...newItems])
      } else {
        setBitacoras(newItems)
      }
      setTotalCount(count || 0)
      setHasMore(newItems.length === PAGE_SIZE)
    } catch (err: any) {
      console.error('Error fetching bitacoras:', err.message)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    fetchBitacoras(0, false)
  }, [targetUnidadId, refreshKey])

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore) {
      fetchBitacoras(bitacoras.length, true)
    }
  }, [bitacoras.length, loadingMore, hasMore])

  const canManage = (entrada: any) => {
    if (isAdmin(perfil)) return true
    return entrada.autor_id === perfil?.id
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header Estilizado */}
      <div 
        className="relative p-6 rounded-[2rem] overflow-hidden shadow-2xl group transition-all duration-500 hover:scale-[1.01]" 
        style={{ backgroundColor: unitColor }}
      >
        <div className="absolute inset-0 bg-pclr2/20 dark:bg-pdclr2/40 backdrop-blur-[2px]" />
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-pclr1/10 dark:bg-pdclr1/10 rounded-full blur-3xl group-hover:scale-110 transition-transform" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left space-y-2">
            <h2 className="text-4xl md:text-6xl font-black font-display uppercase text-pclr12 dark:text-pdclr12 tracking-tighter leading-none drop-shadow-lg">
              {unitName}
            </h2>
            <p className="text-pclr12/90 dark:text-pdclr12/90 font-body italic text-lg md:text-xl font-medium max-w-xl drop-shadow-sm">
              {unitDesc}
            </p>
          </div>
          
          {!inactive && (
            <button 
              onClick={onNuevaEntrada}
              className="px-8 py-4 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 font-black font-display uppercase rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all tracking-widest text-sm"
              style={{ color: unitColor }}
            >
              ✍️ Nueva Historia
            </button>
          )}
        </div>
      </div>

      {/* Grid de Historias */}
      {loading ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-96 bg-pclr3 dark:bg-pdclr3 animate-pulse rounded-[2rem]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {bitacoras.map((entry) => (
            <div key={entry.id} className="bg-pclr1 dark:bg-pdclr1 rounded-[2.5rem] overflow-hidden shadow-lg border border-pclr13 dark:border-pdclr13 flex flex-col group hover:shadow-2xl transition-all duration-500">
              {/* Imagen Destacada o Placeholder */}
              <div className="relative h-56 overflow-hidden cursor-pointer bg-pclr3 dark:bg-pdclr3" onClick={() => onVerEntrada(entry)}>
                {entry.imagenes && entry.imagenes.length > 0 ? (
                  <img src={entry.imagenes[0]} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={entry.titulo} />
                ) : (
                  <div className="w-full h-full bg-pclr3 dark:bg-pdclr3 flex items-center justify-center opacity-40">
                    <span className="text-6xl">📖</span>
                  </div>
                )}
                <div className="absolute top-4 left-4">
                  <span className="px-4 py-1.5 bg-pclr2/90 dark:bg-pdclr2/90 backdrop-blur-md text-pclr12 dark:text-pdclr12 rounded-full text-[0.8em] font-black uppercase tracking-widest border border-pclr13 dark:border-pdclr13">
                    {new Date(entry.fecha_suceso).toLocaleDateString('es-CL', { month: 'long', day: 'numeric' })}
                  </span>
                </div>
                {entry.excluir_dirigentes && (
                  <div className="absolute top-4 right-4">
                    <span className="p-2 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-full shadow-lg" title="Solo NNJ">
                      🔒
                    </span>
                  </div>
                )}
              </div>

              {/* Contenido */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <h3 className="text-xl font-black font-display uppercase tracking-tight line-clamp-2 leading-tight text-pclr4 dark:text-pdclr4 group-hover:text-pclr5 dark:group-hover:text-pdclr5 transition-colors">
                    {entry.titulo}
                  </h3>
                  <p className="text-sm text-pclr7 dark:text-pdclr7 line-clamp-3 leading-relaxed font-body italic">
                    {entry.historia}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-pclr13 dark:border-pdclr13 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 rounded-full flex items-center justify-center text-[0.8em] font-black uppercase">
                      {entry.autor?.nombres?.[0]}{entry.autor?.apellidos?.[0]}
                    </div>
                    <span className="text-[0.8em] font-bold text-pclr7 dark:text-pdclr7 uppercase truncate max-w-[100px]">
                      {entry.autor?.nombres}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => onVerEntrada(entry)} 
                      className="p-2.5 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr10 hover:text-pclr12 dark:hover:bg-pdclr10 dark:hover:text-pdclr12 rounded-xl transition-all text-sm shadow-sm" 
                      title="Leer más"
                    >
                      📖
                    </button>
                    {canManage(entry) && !inactive && (
                      <>
                        <button 
                          onClick={() => onEditEntrada(entry)} 
                          className="p-2.5 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr6 hover:text-pclr12 dark:hover:bg-pdclr6 dark:hover:text-pdclr12 rounded-xl transition-all text-sm shadow-sm" 
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button 
                          onClick={() => onDelete(entry.id)} 
                          className="p-2.5 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr5 hover:text-pclr12 dark:hover:bg-pdclr5 dark:hover:text-pdclr12 rounded-xl transition-all text-sm shadow-sm" 
                          title="Eliminar"
                        >
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {bitacoras.length === 0 && (
            <div className="col-span-full py-32 text-center border-4 border-dashed border-pclr13 dark:border-pdclr13 rounded-[2rem] opacity-40">
              <span className="text-6xl block mb-4">🖋️</span>
              <p className="text-2xl font-black font-display uppercase tracking-widest italic text-pclr4 dark:text-pdclr4">
                Aún no hay historias en el {unitName}
              </p>
              <p className="font-body text-lg text-pclr7 dark:text-pdclr7">Sé el primero en contar una aventura.</p>
            </div>
          )}
        </div>
      )}

      {/* Load More + Counter */}
      {!loading && bitacoras.length > 0 && (
        <div className="flex flex-col items-center gap-3 pt-4">
          <p className="text-sm font-bold text-pclr7 dark:text-pdclr7 uppercase tracking-widest">
            Mostrando {bitacoras.length} de {totalCount}
          </p>
          {hasMore && (
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="px-8 py-3 bg-pclr3 dark:bg-pdclr3 text-pclr4 dark:text-pdclr4 hover:bg-pclr10 hover:text-pclr12 dark:hover:bg-pdclr10 dark:hover:text-pdclr12 font-black font-display uppercase rounded-2xl transition-all tracking-widest text-sm shadow-md disabled:opacity-50"
            >
              {loadingMore ? '⏳ Cargando...' : '📜 Cargar más'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
