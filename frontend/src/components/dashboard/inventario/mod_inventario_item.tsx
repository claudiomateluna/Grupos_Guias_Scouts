'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { compressImage } from '@/lib/image-utils'
import type { InventarioItem, Unidad } from '@/types'
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/error-utils';
import { CommaSeparatedAutocomplete } from '@/components/ui/CommaSeparatedAutocomplete';

interface DashModInventarioItemProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  editingItem: any
  perfil: { id: string; unidad_id?: number | null }
  unidades: Unidad[]
}

const CATEGORIAS = ['Camping', 'Cocina', 'Material Didáctico', 'Herramientas', 'Uniformes/Mística', 'Alimentos', 'Otros']
const ESTADOS = ['Disponible', 'En Uso', 'En Reparación', 'Baja/Perdido']
const CONDICIONES = ['Nuevo', 'Casi Nuevo', 'Funcional', 'Deteriorado', 'Necesita Cambio', 'Roto']
const ORIGENES = ['Comprado', 'Donado']

export default function DashModInventarioItem({ isOpen, onClose, onSuccess, editingItem, perfil, unidades }: DashModInventarioItemProps) {
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadingBoleta, setUploadingBoleta] = useState(false)
  const [ubicacionSuggestions, setUbicacionSuggestions] = useState<string[]>(['Sede Grupo', 'Bodega'])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const boletaInputRef = useRef<HTMLInputElement>(null)
  
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    cantidad: 1,
    categoria: 'Otros',
    estado: 'Disponible',
    condicion: 'Funcional',
    marca: '',
    modelo: '',
    numero_serie: '',
    etiqueta_inventario: '',
    origen: '',
    fecha_adquisicion: '',
    tiene_garantia: false,
    fecha_garantia: '',
    boleta_garantia_url: '',
    ubicacion: 'Sede Grupo',
    unidad_id: null as number | string | null,
    fecha_caducidad: '',
    imagenes: [] as string[]
  })

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    async function loadUbicaciones() {
      try {
        const { data } = await supabase
          .from('inventario')
          .select('ubicacion')
          .not('ubicacion', 'is', null)

        if (cancelled) return

        const seen = new Map<string, string>()
        for (const defLoc of ['Sede Grupo', 'Bodega']) {
          seen.set(defLoc.toLowerCase(), defLoc)
        }
        if (data) {
          for (const row of data) {
            const loc = typeof row.ubicacion === 'string' ? row.ubicacion.trim() : ''
            if (loc && !seen.has(loc.toLowerCase())) {
              seen.set(loc.toLowerCase(), loc)
            }
          }
        }
        setUbicacionSuggestions(Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'es')))
      } catch (err) {
        console.warn('Error cargando ubicaciones de inventario:', err)
      }
    }
    loadUbicaciones()
    return () => { cancelled = true }
  }, [isOpen])

  useEffect(() => {
    if (editingItem) {
      setFormData({
        ...editingItem,
        nombre: editingItem.nombre || '',
        descripcion: editingItem.descripcion || '',
        categoria: editingItem.categoria || 'Otros',
        estado: editingItem.estado || 'Disponible',
        condicion: editingItem.condicion || 'Funcional',
        marca: editingItem.marca || '',
        modelo: editingItem.modelo || '',
        numero_serie: editingItem.numero_serie || '',
        etiqueta_inventario: editingItem.etiqueta_inventario || '',
        origen: editingItem.origen || '',
        ubicacion: editingItem.ubicacion || '',
        unidad_id: editingItem.unidad_id,
        fecha_caducidad: editingItem.fecha_caducidad || '',
        fecha_adquisicion: editingItem.fecha_adquisicion || '',
        fecha_garantia: editingItem.fecha_garantia || '',
        boleta_garantia_url: editingItem.boleta_garantia_url || '',
        tiene_garantia: !!editingItem.tiene_garantia,
        imagenes: editingItem.imagen_url ? [editingItem.imagen_url] : (editingItem.imagenes || [])
      })
    } else {
      setFormData({
        nombre: '',
        descripcion: '',
        cantidad: 1,
        categoria: 'Otros',
        estado: 'Disponible',
        condicion: 'Funcional',
        marca: '',
        modelo: '',
        numero_serie: '',
        etiqueta_inventario: '',
        origen: '',
        fecha_adquisicion: '',
        tiene_garantia: false,
        fecha_garantia: '',
        boleta_garantia_url: '',
        ubicacion: 'Sede Grupo',
        unidad_id: null,
        fecha_caducidad: '',
        imagenes: []
      })
    }
  }, [editingItem, isOpen])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    try {
      const newUrls = [...(formData.imagenes || [])]

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const compressedFile = await compressImage(file)
        const fileExt = compressedFile.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`
        
        const { data, error } = await supabase.storage
          .from('inventario')
          .upload(fileName, compressedFile)

        if (error) throw error

        const { data: { publicUrl } } = supabase.storage
          .from('inventario')
          .getPublicUrl(fileName)

        newUrls.push(publicUrl)
      }

      setFormData({ ...formData, imagenes: newUrls })
    } catch (err: unknown) {
      toast.error('Error al subir imagen: ' + getErrorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  const handleBoletaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingBoleta(true)
    try {
      const fileToUpload = file.type.startsWith('image/') ? await compressImage(file) : file
      const fileExt = fileToUpload.name.split('.').pop() || 'bin'
      const fileName = `boletas/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`

      const { error } = await supabase.storage
        .from('inventario')
        .upload(fileName, fileToUpload)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('inventario')
        .getPublicUrl(fileName)

      setFormData(prev => ({ ...prev, boleta_garantia_url: publicUrl }))
      toast.success('Boleta adjuntada correctamente')
    } catch (err: unknown) {
      toast.error('Error al subir boleta: ' + getErrorMessage(err))
    } finally {
      setUploadingBoleta(false)
      if (boletaInputRef.current) boletaInputRef.current.value = ''
    }
  }

  const handleRemoveImage = (index: number) => {
    setFormData({
      ...formData,
      imagenes: formData.imagenes.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        nombre: formData.nombre,
        descripcion: formData.descripcion || null,
        cantidad: formData.cantidad,
        categoria: formData.categoria,
        estado: formData.estado,
        condicion: formData.condicion,
        marca: formData.marca?.trim() || null,
        modelo: formData.modelo?.trim() || null,
        numero_serie: formData.numero_serie?.trim() || null,
        etiqueta_inventario: formData.etiqueta_inventario?.trim() || null,
        origen: formData.origen || null,
        fecha_adquisicion: formData.fecha_adquisicion || null,
        tiene_garantia: formData.tiene_garantia,
        fecha_garantia: formData.tiene_garantia ? (formData.fecha_garantia || null) : null,
        boleta_garantia_url: formData.tiene_garantia ? (formData.boleta_garantia_url || null) : null,
        ubicacion: formData.ubicacion?.trim() || null,
        unidad_id: formData.unidad_id === 'grupal' ? null : formData.unidad_id,
        fecha_caducidad: formData.fecha_caducidad || null,
        imagen_url: formData.imagenes.length > 0 ? formData.imagenes[0] : null
      }

      if (editingItem) {
        const { error } = await supabase.from('inventario').update(payload).eq('id', editingItem.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('inventario').insert(payload)
        if (error) throw error
      }

      onSuccess()
      onClose()
    } catch (err: unknown) {
      console.error('Inventario error:', err);
      const msg = err instanceof Error ? err.message : (err && typeof err === 'object' && 'message' in err) ? String((err as { message: unknown }).message) : String(err);
      toast.error('Error al guardar: ' + msg)
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-[110] flex items-center justify-center p-2 md:p-4 animate-in fade-in duration-300">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full max-w-3xl rounded-[1rem] p-2 shadow-2xl border-4 border-pclr13 dark:border-pdclr13 overflow-y-auto max-h-[95vh]">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl md:text-3xl font-black font-display uppercase text-pclr6 tracking-tighter">
            {editingItem ? 'Actualizar Recurso' : 'Nuevo Recurso Inventario'}
          </h2>
          <button onClick={onClose} className="text-2xl opacity-40 hover:opacity-100 transition-all">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2 text-[1em]">
          {/* Bloque 1: Identificación */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Nombre del Objeto</label>
              <input required value={formData.nombre || ''} onChange={e => setFormData({...formData, nombre: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold" placeholder="Ej: Carpa técnica 4p..." />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Categoría</label>
                <select value={formData.categoria || 'Otros'} onChange={e => setFormData({...formData, categoria: e.target.value})} className="w-full p-3 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold uppercase text-[0.9em]">
                  {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Cantidad</label>
                <input type="number" min="1" value={formData.cantidad || 1} onChange={e => setFormData({...formData, cantidad: parseInt(e.target.value)})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold" />
              </div>
            </div>
          </div>

          {/* Bloque 1B: Identificación Técnica (Opcional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Marca</label>
              <input value={formData.marca || ''} onChange={e => setFormData({...formData, marca: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold text-[0.95em]" placeholder="Ej: Doite..." />
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Modelo</label>
              <input value={formData.modelo || ''} onChange={e => setFormData({...formData, modelo: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold text-[0.95em]" placeholder="Ej: Himalaya 4..." />
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">N° de Serie</label>
              <input value={formData.numero_serie || ''} onChange={e => setFormData({...formData, numero_serie: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold text-[0.95em]" placeholder="Ej: SN-123456..." />
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Etiqueta Inv.</label>
              <input value={formData.etiqueta_inventario || ''} onChange={e => setFormData({...formData, etiqueta_inventario: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold text-[0.95em]" placeholder="Ej: INV-001..." />
            </div>
          </div>

          {/* Bloque 2: Estado, Condición y Asignación */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Estado Logístico</label>
              <select value={formData.estado || 'Disponible'} onChange={e => setFormData({...formData, estado: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold uppercase text-[0.9em]">
                {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Condición Física</label>
              <select value={formData.condicion || 'Funcional'} onChange={e => setFormData({...formData, condicion: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold uppercase text-[0.9em]">
                {CONDICIONES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2">Asignación</label>
              <select value={formData.unidad_id || 'grupal'} onChange={e => setFormData({...formData, unidad_id: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold uppercase text-[0.9em]">
                <option value="grupal">⚜️ GRUPAL</option>
                {unidades.map(u => <option key={u.id} value={u.id}>{u.nombre.toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          {/* FOTOS DEL ESTADO */}
          <div className="space-y-4">
            <label className="text-[0.8em] font-bold uppercase opacity-40 ml-2 block">Fotografías del Estado</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {formData.imagenes?.map((img: string, idx: number) => (
                <div key={idx} className="relative aspect-square rounded-[0.6rem] overflow-hidden shadow-md group">
                  <img src={img} className="w-full h-full object-cover" alt={`inventario-${idx}`} />
                  <button 
                    type="button" 
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 w-6 h-6 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  >✕</button>
                </div>
              ))}
              <button 
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className={`aspect-square rounded-[0.6rem] border-2 border-dashed border-pclr6 flex flex-col items-center justify-center gap-1 hover:bg-pclr3 dark:hover:bg-pdclr3 dark:bg-pdclr3 transition-all ${uploading ? 'animate-pulse opacity-50' : ''}`}
              >
                <span className="text-2xl">{uploading ? '⏳' : '📸'}</span>
                <span className="text-[8px] font-black uppercase text-pclr6">Añadir</span>
              </button>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple accept="image/*" className="hidden" />
          </div>

          {/* Bloque 3: Origen y Trazabilidad */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-pclr3 dark:bg-pdclr3 rounded-[0.6rem]">
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40">Origen</label>
              <select value={formData.origen || ''} onChange={e => setFormData({...formData, origen: e.target.value})} className="w-full p-3 rounded-[0.6rem] border bg-pclr1 dark:bg-pdclr1 font-bold uppercase text-[0.9em]">
                <option value="">Seleccionar...</option>
                {ORIGENES.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40">Fecha Adquisición</label>
              <input type="date" value={formData.fecha_adquisicion || ''} onChange={e => setFormData({...formData, fecha_adquisicion: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr1 dark:bg-pdclr1 font-bold" />
            </div>
            <div className="space-y-1">
              <label className="text-[0.8em] font-bold uppercase opacity-40">Caducidad (Alimentos)</label>
              <input type="date" value={formData.fecha_caducidad || ''} onChange={e => setFormData({...formData, fecha_caducidad: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr1 dark:bg-pdclr1 font-bold" />
            </div>
          </div>

          {/* Bloque 4: Garantía */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
              <div className="flex items-center gap-3 p-3 h-[52px]">
                <input type="checkbox" id="garantia" checked={!!formData.tiene_garantia} onChange={e => setFormData({...formData, tiene_garantia: e.target.checked})} className="w-6 h-6 rounded-md accent-clr6 cursor-pointer" />
                <label htmlFor="garantia" className="font-bold uppercase text-[0.9em] cursor-pointer">¿Tiene Garantía?</label>
              </div>
              {formData.tiene_garantia && (
                <div className="space-y-1 md:col-span-2 animate-in slide-in-from-left duration-300">
                  <label className="text-[0.8em] font-bold uppercase opacity-70 text-pclr6">Fecha Límite de Garantía</label>
                  <input type="date" required={formData.tiene_garantia} value={formData.fecha_garantia || ''} onChange={e => setFormData({...formData, fecha_garantia: e.target.value})} className="w-full p-2 rounded-[0.6rem] border border-pclr6 bg-pclr1 dark:bg-pdclr1 font-bold" />
                </div>
              )}
            </div>

            {formData.tiene_garantia && (
              <div className="p-2 rounded-[0.6rem] border border-pclr6/50 bg-pclr3/60 dark:bg-pdclr3/60 space-y-2 animate-in fade-in duration-300">
                <label className="text-[0.8em] font-bold uppercase text-pclr4 dark:text-pdclr4 block">
                  🧾 Boleta / Comprobante de Compra (Imagen o PDF)
                </label>
                {formData.boleta_garantia_url ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-[0.6rem] bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700">
                    <a
                      href={formData.boleta_garantia_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[0.85em] font-bold text-blue-700 dark:text-blue-400 underline hover:opacity-80 flex items-center gap-1.5"
                    >
                      📄 Ver boleta adjunta
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={uploadingBoleta}
                        onClick={() => boletaInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg text-[0.8em] font-bold uppercase bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-zinc-200 hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                      >
                        {uploadingBoleta ? '⏳ Subiendo...' : '🔄 Cambiar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, boleta_garantia_url: '' }))}
                        className="px-3 py-1.5 rounded-lg text-[0.8em] font-bold uppercase bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                      >
                        ✕ Quitar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingBoleta}
                    onClick={() => boletaInputRef.current?.click()}
                    className={`w-full py-3 px-4 rounded-xl border-2 border-dashed border-pclr6 bg-white dark:bg-zinc-900 text-pclr4 dark:text-pdclr4 font-bold text-[0.85em] uppercase flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-all cursor-pointer ${uploadingBoleta ? 'animate-pulse opacity-60' : ''}`}
                  >
                    <span>{uploadingBoleta ? '⏳ Subiendo boleta...' : '🧾 Adjuntar Boleta (Foto o PDF)'}</span>
                  </button>
                )}
                <input
                  type="file"
                  ref={boletaInputRef}
                  onChange={handleBoletaUpload}
                  accept="image/*,application/pdf,.pdf"
                  className="hidden"
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[0.8em] font-bold uppercase opacity-40 ml-1">📍 Ubicación</label>
            <CommaSeparatedAutocomplete
              singleValue
              value={formData.ubicacion || ''}
              onChange={val => setFormData({ ...formData, ubicacion: val })}
              suggestions={ubicacionSuggestions}
              placeholder="Ej: Sede Grupo, Bodega, Casa Dirigente..."
              className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 font-bold text-[0.95em]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[0.8em] font-bold uppercase opacity-40">Descripción / Detalles Adicionales</label>
            <textarea value={formData.descripcion || ''} onChange={e => setFormData({...formData, descripcion: e.target.value})} className="w-full p-2 rounded-[0.6rem] border bg-pclr3 dark:bg-pdclr3 h-20 font-bold" placeholder="Escribe detalles adicionales..." />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving || uploading || uploadingBoleta} className="flex-1 py-4 bg-clr4 dark:bg-dclr4 text-white font-black uppercase rounded-[0.6rem] shadow-xl hover:brightness-110 active:scale-95 transition-all disabled:opacity-50">
              {saving ? '⌛ Guardando...' : editingItem ? '💾 Actualizar Recurso' : '💾 Crear Recurso'}
            </button>
            <button type="button" onClick={onClose} className="p-4 bg-pclr3 dark:bg-pdclr3 text-pclr7 font-bold uppercase rounded-[0.6rem] tracking-widest">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
