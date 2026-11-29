'use client'

import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { supabase } from '@/lib/supabase'
import dynamic from 'next/dynamic'
import 'suneditor/dist/css/suneditor.min.css'
import SecondaryHeader from '@/components/SecondaryHeader'
import { uploadToStorage } from '@/lib/storage-utils'
import { isDirectivo } from '@/lib/roles'
import { processArticleImage } from '@/lib/image-utils'
import type { Categoria } from '@/types'
import { toast } from 'sonner'
import { CommaSeparatedAutocomplete } from '@/components/ui/CommaSeparatedAutocomplete'

const SunEditor = dynamic(() => import('suneditor-react'), { ssr: false })

const DURACIONES = [
  '05 minutos', '10 minutos', '15 minutos', '20 minutos', '25 minutos', '30 minutos', 
  '35 minutos', '40 minutos', '45 minutos', '50 minutos', '55 minutos', '60 minutos', 
  '90 minutos', '120 minutos', '180 minutos', 'todo el día'
]

const PARTICIPANTES = [
  'individual', '02 participantes', '04 participantes', '06 participantes', '08 participantes', 
  '10 participantes', '12 participantes', '16 participantes', '24 participantes', '32 participantes'
]

const LUGARES_TREE = [
  { name: 'Exterior', children: [{ name: 'Campo Abierto', children: ['Bosque', 'Cerro', 'Río', 'Montaña'] }, { name: 'Campo Delimitado', children: ['Cancha', 'Piscina'] }] },
  { name: 'Interior', children: ['Bus', 'Gimnacio', 'Sala', 'Salón'] }
]

const UNIT_MAP: Record<string, number> = { 'bandada': 6, 'golondrinas': 6, 'manada': 1, 'compañía': 2, 'compania': 2, 'tropa': 3, 'avanzada': 4, 'clan': 5 }
const AREA_MAP: Record<string, number> = { 'corporalidad': 1, 'creatividad': 2, 'carácter': 3, 'afectividad': 4, 'sociabilidad': 5, 'espiritualidad': 6 }

interface LugarNode {
  name: string
  children: (string | { name: string; children: string[] })[]
}

interface ObjetivoDisponible {
  id: string
  texto_infantil: string
  texto_terminal?: string | null
  rango_edad?: string | null
  area: { nombre: string } | null
  unidad: { nombre: string; colores: { primario?: string | null } | string | null } | null
}

interface ObjEdSeleccionado extends ObjetivoDisponible {
  como_se_cumple: string
}

interface ArticuloForm {
  titulo: string
  contenido: string
  extracto: string
  imagen_destacada: string
  categorias_ids: string[]
  etiquetas_input: string
  unidades: string[]
  areas: string[]
  lugares: string[]
  justificacion_areas: string
  materiales: string
  objetivos_input: string
  participantes: string
  duracion: string
  cantidad: string
  variaciones: string
  recomendaciones: string
  lugar_nacimiento: string
  pais_nacimiento: string
  fecha_nacimiento: string
  fecha_defuncion: string
  lugar_hecho: string
  pais_hecho: string
  ano_hecho: string
}

export default function CrearArticuloPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [sugerencias, setSugerencias] = useState({ objetivos: [] as string[], materiales: [] as string[], lugares: [] as string[], paises: [] as string[], etiquetas: [] as string[] })
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [imageMode, setImageMode] = useState<'url' | 'upload'>('url')
  const [mounted, setMounted] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Estados para Objetivos Educativos
  const [objsDisponibles, setObjsDisponibles] = useState<ObjetivoDisponible[]>([])
  const [selectedObjsEd, setSelectedObjsEd] = useState<ObjEdSeleccionado[]>([])
  const [searchObj, setSearchObj] = useState('')
  const [fetchingObjs, setFetchingObjs] = useState(false)
  const [descargas, setDescargas] = useState<{ nombre: string; url: string }[]>([])

  // Estados para Importador Interoperable
  const [mostrarImportador, setMostrarImportador] = useState(false)
  const [importInput, setImportInput] = useState('')
  const [importando, setImportando] = useState(false)

  const addDescarga = () => setDescargas([...descargas, { nombre: '', url: '' }])
  const removeDescarga = (index: number) => setDescargas(descargas.filter((_, i) => i !== index))
  const handleDescargaChange = (index: number, field: 'nombre' | 'url', value: string) => {
    setDescargas(descargas.map((d, i) => i === index ? { ...d, [field]: value } : d))
  }
  
  const { register, handleSubmit, watch, setValue, getValues } = useForm({
    defaultValues: {
      titulo: '', contenido: '', extracto: '', imagen_destacada: '',
      categorias_ids: [] as string[], etiquetas_input: '',
      unidades: [] as string[], areas: [] as string[], lugares: [] as string[],
      justificacion_areas: '',
      materiales: '', objetivos_input: '', participantes: PARTICIPANTES[1],
      duracion: DURACIONES[5], cantidad: PARTICIPANTES[1],
      variaciones: '', recomendaciones: '',
      lugar_nacimiento: '', pais_nacimiento: '', fecha_nacimiento: '', fecha_defuncion: '',
      lugar_hecho: '', pais_hecho: '', ano_hecho: ''
    }
  })
  
  const selectedCatIds = watch('categorias_ids') || []
  const selectedUnits = watch('unidades') || []
  const selectedAreas = watch('areas') || []
  const contenido = watch('contenido') || ''
  const currentImage = watch('imagen_destacada')
  const objetivosInput = watch('objetivos_input') || ''
  const materialesInput = watch('materiales') || ''
  const etiquetasInput = watch('etiquetas_input') || ''

  // Efecto para cargar objetivos educativos dinámicamente
  useEffect(() => {
    const fetchObjs = async () => {
      if (selectedUnits.length === 0 || selectedAreas.length === 0) {
        setObjsDisponibles([]);
        return;
      }

      setFetchingObjs(true)
      const unitIds = selectedUnits.map(u => UNIT_MAP[u.toLowerCase()]).filter(id => id)
      const areaIds = selectedAreas.map(a => AREA_MAP[a.toLowerCase()]).filter(id => id)

      try {
        const { data, error } = await supabase
          .from('progresion_objetivos')
          .select('*, area:progresion_areas(nombre), unidad:unidades(nombre, colores)')
          .in('unidad_id', unitIds)
          .in('area_id', areaIds)
          .order('unidad_id', { ascending: true })
          .order('area_id', { ascending: true })
        
        if (error) throw error
        setObjsDisponibles(data || [])
      } catch (err) {
        console.error('Error fetching objectives:', err)
      } finally {
        setFetchingObjs(false)
      }
    }
    fetchObjs()
  }, [selectedUnits, selectedAreas])

  useEffect(() => {
    setMounted(true)
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/login'; return; }

      const { data: cats } = await supabase.from('categorias').select('*').order('nombre')
      setCategorias(cats || [])

      const params = new URLSearchParams(window.location.search)
      const preSelectedCat = params.get('categoria')
      if (preSelectedCat) {
        setValue('categorias_ids', [preSelectedCat])
      }
      const preSelectedUnidad = params.get('unidad')
      if (preSelectedUnidad) {
        setValue('unidades', [preSelectedUnidad.toLowerCase()])
      }

      const { data: arts } = await supabase.from('articulos').select('metadata, etiquetas')
      const s = { objetivos: new Set<string>(), materiales: new Set<string>(), lugares: new Set<string>(), paises: new Set<string>(), etiquetas: new Set<string>() }
      
      arts?.forEach(a => {
        const m = a.metadata || {}
        const rawObjs = m.objetivos;
        if (rawObjs) {
          if (Array.isArray(rawObjs)) rawObjs.forEach((o: string) => { if(o) s.objetivos.add(o.trim()) })
          else if (typeof rawObjs === 'string') rawObjs.split(',').forEach((o: string) => { if(o) s.objetivos.add(o.trim()) })
        }
        a.etiquetas?.forEach((t: string) => { if(t) s.etiquetas.add(t.trim()) })
        const rawMats = m.materiales;
        if (rawMats) {
          if (Array.isArray(rawMats)) rawMats.forEach((mat: string) => s.materiales.add(mat.trim()))
          else if (typeof rawMats === 'string') rawMats.split(',').forEach((mat: string) => s.materiales.add(mat.trim()))
        }
        if (m.lugar_nacimiento) s.lugares.add(String(m.lugar_nacimiento))
        if (m.lugar_hecho) s.lugares.add(String(m.lugar_hecho))
        if (m.pais_nacimiento) s.paises.add(String(m.pais_nacimiento))
        if (m.pais_hecho) s.paises.add(String(m.pais_hecho))
      })

      setSugerencias({
        objetivos: Array.from(s.objetivos).sort(),
        materiales: Array.from(s.materiales).sort(),
        lugares: Array.from(s.lugares).sort(),
        paises: Array.from(s.paises).sort(),
        etiquetas: Array.from(s.etiquetas).sort()
      })
      setLoading(false)
    }
    checkAuth()
  }, [])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const title = getValues('titulo') || 'Artículo'
      const selectedCatIds = getValues('categorias_ids') || []

      const getPrimaryCategoryName = (selectedIds: string[], allCats: Categoria[]): string => {
        const ids = selectedIds.map(id => parseInt(id))
        const filteredCats = allCats.filter(c => {
          if (!ids.includes(c.id)) return false
          
          let current = c
          while (current?.parent_id) {
            const parent = allCats.find(p => p.id === current.parent_id)
            if (!parent) break
            current = parent
          }
          const rootName = current?.nombre?.toLowerCase() || ''
          return !['áreas de desarrollo', 'unidades', 'lugar de la actividad', 'duración de la actividad', 'cantidad de participantes'].includes(rootName)
        })

        const subCats = filteredCats.filter(c => c.parent_id !== null)
        if (subCats.length > 0) return subCats[0].nombre
        if (filteredCats.length > 0) return filteredCats[0].nombre
        return 'Scout'
      }

      const categoryName = getPrimaryCategoryName(selectedCatIds, categorias)
      const processedFile = await processArticleImage(file, title, categoryName)
      const publicUrl = await uploadToStorage(processedFile, 'articulos', 'blog')
      setValue('imagen_destacada', publicUrl)
    } catch (err: unknown) {
      toast.error('Error al subir imagen: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setUploading(false)
    }
  }

  const handleCatChange = (catId: number, isChecked: boolean) => {
    let currentIds = [...getValues('categorias_ids')]
    if (isChecked) {
      const addWithParents = (id: number) => {
        if (!currentIds.includes(id.toString())) {
          currentIds.push(id.toString())
          const cat = categorias.find(c => c.id === id)
          if (cat?.parent_id) addWithParents(cat.parent_id)
        }
      }
      addWithParents(catId)
    } else {
      currentIds = currentIds.filter(id => id !== catId.toString())
    }
    setValue('categorias_ids', currentIds)
  }

  const toggleObjEd = (obj: ObjetivoDisponible) => {
    if (selectedObjsEd.find(o => o.id === obj.id)) {
      setSelectedObjsEd(selectedObjsEd.filter(o => o.id !== obj.id))
    } else {
      setSelectedObjsEd([...selectedObjsEd, { ...obj, como_se_cumple: '' }])
    }
  }

  const handleComoSeCumpleChange = (id: string, text: string) => {
    setSelectedObjsEd(prev => prev.map(o => o.id === id ? { ...o, como_se_cumple: text } : o))
  }

  const onSubmit = async (data: ArticuloForm) => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Sesión expirada")
      const { data: perfil } = await supabase.from('perfiles').select('rol_id').eq('id', user.id).single()
      const puedePublicarDirecto = perfil ? isDirectivo(perfil) : false
      const estadoFinal = puedePublicarDirecto ? 'publicado' : 'borrador'

      const { titulo, contenido, extracto, categorias_ids, etiquetas_input, objetivos_input, materiales, imagen_destacada, ...metas } = data
      const contenidoFinal = (contenido || '').replace(/&nbsp;/g, ' ').replace(/\u00A0/g, ' ').trim();
      const textoLimpio = contenidoFinal.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
      const extractoAuto = extracto || (textoLimpio.substring(0, 160).trim() + (textoLimpio.length > 160 ? '...' : ''))
      
      const tags = etiquetas_input ? etiquetas_input.split(',').map((s: string) => s.trim()).filter((s: string) => s) : []
      const finalObjetivos = objetivos_input ? objetivos_input.split(',').map((s: string) => s.trim()).filter((s: string) => s) : []
      const finalMateriales = materiales ? materiales.split(',').map((s: string) => s.trim()).filter((s: string) => s) : []

      const metadataFinal = { 
        ...metas, 
        objetivos: finalObjetivos, 
        materiales: finalMateriales,
        descargas: descargas.filter(d => d.nombre.trim() && d.url.trim()),
        objetivos_educativos: selectedObjsEd.map(o => ({ 
          id: o.id, 
          texto: o.texto_infantil, 
          unidad: o.unidad?.nombre ?? '', 
          area: o.area?.nombre ?? '',
          como_se_cumple: o.como_se_cumple || null
        }))
      }
      
      const slug = titulo.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '')

      const { data: art, error } = await supabase.from('articulos').insert([{
        titulo, slug, contenido: contenidoFinal, extracto: extractoAuto, 
        metadata: metadataFinal, etiquetas: tags, imagen_destacada, 
        estado: estadoFinal, autor_id: user.id
      }]).select().single()

      if (error) throw error

      if (categorias_ids.length > 0) {
        const relations = categorias_ids.map((id: string) => ({ articulo_id: art.id, categoria_id: parseInt(id) }))
        await supabase.from('articulo_categorias').insert(relations)
      }

      // Guardar objetivos educativos en la tabla relacional
      if (selectedObjsEd.length > 0) {
        const objRelations = selectedObjsEd.map(o => ({
          articulo_id: art.id,
          objetivo_id: o.id,
          como_se_cumple: o.como_se_cumple || null
        }))
        const { error: relErr } = await supabase.from('articulo_objetivos_educativos').insert(objRelations)
        if (relErr) {
          console.error("Error al guardar objetivos educativos en tabla relacional:", relErr)
        }
      }

      if (puedePublicarDirecto) toast.success('¡Artículo publicado con éxito!');
      else toast.success('¡Recibido! Tu artículo ha sido enviado a revisión por la directiva.');
      window.location.href = '/blog'
    } catch (e: unknown) { toast.error('Error: ' + (e instanceof Error ? e.message : String(e))) } finally { setLoading(false) }
  }

  if (!mounted || loading) return <div className="p-20 text-center font-body text-gray-600 dark:text-zinc-400 font-black italic tracking-widest text-[0.85em] uppercase">Preparando el taller...</div>

  const hasAncestor = (catId: number, slug: string): boolean => {
    const cat = categorias.find(c => c.id === catId)
    if (!cat) return false
    if (cat.slug === slug) return true
    if (cat.parent_id) return hasAncestor(cat.parent_id, slug)
    return false
  }

  const isActividad = selectedCatIds.some(id => hasAncestor(parseInt(id), 'actividades'))
  const isBiografia = selectedCatIds.some(id => hasAncestor(parseInt(id), 'biografias'))
  const isHistoriaScout = selectedCatIds.some(id => hasAncestor(parseInt(id), 'historia-scout') || hasAncestor(parseInt(id), 'historias-scouts'))

  const aplicarPackage = (pkg: any) => {
    if (!pkg || !pkg.actividad) {
      toast.error('El formato de la ficha no es válido');
      return;
    }
    const act = pkg.actividad;
    setValue('titulo', act.titulo || '');
    setValue('extracto', act.extracto || '');
    setValue('contenido', act.contenido_html || '', { shouldDirty: true });
    setValue('imagen_destacada', act.imagen_destacada || '');

    if (Array.isArray(act.etiquetas)) {
      setValue('etiquetas_input', act.etiquetas.join(', '));
    }

    if (act.metadata) {
      const m = act.metadata;
      if (Array.isArray(m.unidades)) {
        setValue('unidades', m.unidades.map((u: string) => u.toLowerCase()));
      }
      if (Array.isArray(m.areas_desarrollo)) {
        setValue('areas', m.areas_desarrollo.map((a: string) => a.toLowerCase()));
      } else if (Array.isArray(m.areas)) {
        setValue('areas', m.areas.map((a: string) => a.toLowerCase()));
      }
      if (Array.isArray(m.lugares)) {
        setValue('lugares', m.lugares);
      }
      if (m.materiales) {
        setValue('materiales', Array.isArray(m.materiales) ? m.materiales.join(', ') : m.materiales);
      }
      const rawObjs = m.objetivos_generales || m.objetivos;
      if (rawObjs) {
        const formatearObjs = (val: any): string => {
          if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean).join(', ');
          if (typeof val === 'string') {
            if (val.includes('\n') || val.includes(';')) {
              return val.split(/[\n;]+/).map((s) => s.trim()).filter(Boolean).join(', ');
            }
            return val.trim();
          }
          return String(val);
        };
        setValue('objetivos_input', formatearObjs(rawObjs));
      }
      if (m.duracion) setValue('duracion', m.duracion);
      if (m.cantidad || m.participantes) {
        const rawCant = String(m.cantidad || m.participantes).trim();
        const digits = rawCant.replace(/\D/g, '');
        const matched = PARTICIPANTES.find(
          (p) =>
            p.toLowerCase() === rawCant.toLowerCase() ||
            (digits && p.replace(/\D/g, '') === digits)
        );
        setValue('cantidad', matched || rawCant);
      }
      if (m.variaciones) setValue('variaciones', m.variaciones);
      if (m.recomendaciones) setValue('recomendaciones', m.recomendaciones);
      if (m.justificacion_areas) setValue('justificacion_areas', m.justificacion_areas);
      if (Array.isArray(m.descargas)) setDescargas(m.descargas);
    }

    if (Array.isArray(act.categorias_slugs) && categorias.length > 0) {
      const matched = categorias
        .filter((c) => act.categorias_slugs.includes(c.slug))
        .map((c) => c.id.toString());
      if (matched.length > 0) {
        setValue('categorias_ids', matched);
      }
    }

    if (Array.isArray(act.metadata?.objetivos_educativos)) {
      const importedObjs: ObjEdSeleccionado[] = act.metadata.objetivos_educativos.map((o: any) => ({
        id: o.codigo || o.id || (typeof crypto !== 'undefined' ? crypto.randomUUID() : Math.random().toString()),
        texto_infantil: o.texto_infantil || o.texto || '',
        texto_terminal: o.texto_terminal || '',
        rango_edad: o.rango_edad || '',
        area: { nombre: typeof o.area === 'object' ? o.area?.nombre : (o.area || '') },
        unidad: {
          nombre: typeof o.unidad === 'object' ? o.unidad?.nombre : (o.unidad || ''),
          colores: { primario: (typeof o.unidad === 'object' ? o.unidad?.colores?.primario : o.color) || '#cb3327' },
        },
        como_se_cumple: o.como_se_cumple || '',
      }));
      setSelectedObjsEd(importedObjs);
    }

    toast.success(`Actividad "${act.titulo}" cargada con éxito. Revisa y guarda cuando quieras.`);
    setImportInput('');
    setMostrarImportador(false);
  };

  const handleImportarActividad = async () => {
    if (!importInput.trim()) {
      toast.error('Por favor ingresa una URL o pega el código JSON de la actividad');
      return;
    }
    setImportando(true);
    try {
      const raw = importInput.trim();
      if (raw.startsWith('{') && raw.endsWith('}')) {
        const parsed = JSON.parse(raw);
        aplicarPackage(parsed);
      } else if (raw.startsWith('http://') || raw.startsWith('https://')) {
        const res = await fetch(`/api/actividades/fetch-remote?url=${encodeURIComponent(raw)}`);
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok) {
          let errorMsg = `Error ${res.status} al consultar la URL remota`;
          if (contentType.includes('application/json')) {
            const errData = await res.json().catch(() => ({}));
            if (errData.error) errorMsg = errData.error;
          }
          throw new Error(errorMsg);
        }
        if (!contentType.includes('application/json')) {
          throw new Error('La respuesta del servidor no tiene formato JSON válido');
        }
        const data = await res.json();
        aplicarPackage(data);
      } else {
        toast.error('Ingresa una URL válida (http...) o una cadena JSON estructurada.');
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Error al procesar la actividad.');
    } finally {
      setImportando(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-zinc-950 font-body transition-colors">
      <SecondaryHeader />
      <main className="max-w-[1120px] mx-auto px-3 sm:px-4 py-28 sm:py-32">
        <div className="bg-white dark:bg-zinc-900 rounded-[1.5rem] p-4 sm:p-8 shadow-xl border border-gray-200 dark:border-zinc-800 animate-in fade-in zoom-in duration-500">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-200 dark:border-zinc-800 pb-4 mb-6 gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-zinc-100 uppercase tracking-tight font-display m-0">
              Nueva Entrada
            </h1>
            <button
              type="button"
              onClick={() => setMostrarImportador(!mostrarImportador)}
              className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-800 dark:text-zinc-200 font-bold text-[0.85em] uppercase tracking-wider transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer border border-gray-300 dark:border-zinc-700 shadow-sm"
            >
              <span>📥</span>
              <span>{mostrarImportador ? 'Cerrar Asistente' : 'Importar Actividad Externa'}</span>
            </button>
          </div>

          {mostrarImportador && (
            <div className="mb-8 p-5 rounded-2xl bg-gray-50 dark:bg-zinc-800/60 border-2 border-dashed border-[#cb3327]/50 space-y-3 animate-fadeIn">
              <div className="flex items-center gap-2">
                <span className="text-2xl">⚜️</span>
                <div>
                  <h4 className="font-bold text-[0.95em] uppercase tracking-wider text-gray-900 dark:text-zinc-100">
                    Importador de Actividades Scout
                  </h4>
                  <p className="text-[0.85em] text-gray-600 dark:text-zinc-400">
                    Pega la URL del artículo de otro grupo scout o pega el código JSON de la ficha para autocompletar esta entrada.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  value={importInput}
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder="https://nuamana.cl/blog/actividades/juegos/... o código JSON { ... }"
                  className="flex-1 bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 rounded-xl px-4 py-2.5 text-[0.9em] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327]"
                  disabled={importando}
                />
                <button
                  type="button"
                  onClick={handleImportarActividad}
                  disabled={importando}
                  className="px-5 py-2.5 rounded-xl bg-[#cb3327] hover:bg-[#b52d22] text-white font-bold text-[0.85em] uppercase tracking-wider transition-all disabled:opacity-50 shrink-0 cursor-pointer flex items-center justify-center gap-2 shadow-md"
                >
                  {importando ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Cargando...</span>
                    </>
                  ) : (
                    <span>Cargar Actividad</span>
                  )}
                </button>
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3 space-y-6">
              <input 
                {...register('titulo')} 
                className="w-full text-2xl sm:text-3xl font-black border-b border-gray-300 dark:border-zinc-700 focus:border-[#cb3327] dark:focus:border-[#ef4b3a] outline-none py-2 font-display bg-transparent text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-600 transition-colors" 
                placeholder="Título del artículo..." 
                required 
              />

              {isActividad && (
                <div className="p-5 sm:p-6 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-700/80 space-y-4">
                  <h2 className="text-[#cb3327] dark:text-[#ef4b3a] font-black text-[1em] uppercase tracking-widest font-display">
                    Ficha de Actividad
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400 tracking-wider">Unidades</label>
                      <div className="space-y-1.5">
                        {['bandada', 'manada', 'compañía', 'tropa', 'avanzada', 'clan'].map(u => (
                          <label key={u} className="flex items-center gap-2 text-[0.95em] cursor-pointer capitalize font-bold text-gray-800 dark:text-zinc-200 hover:text-black dark:hover:text-white transition-colors">
                            <input type="checkbox" value={u} {...register('unidades')} className="w-4 h-4 rounded text-[#cb3327] focus:ring-[#cb3327]" /> 
                            {u}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400 tracking-wider">Áreas de Desarrollo</label>
                      <div className="space-y-1.5">
                        {['afectividad', 'carácter', 'corporalidad', 'creatividad', 'espiritualidad', 'sociabilidad'].map(a => (
                          <label key={a} className="flex items-center gap-2 text-[0.95em] cursor-pointer capitalize font-bold text-gray-800 dark:text-zinc-200 hover:text-black dark:hover:text-white transition-colors">
                            <input type="checkbox" value={a} {...register('areas')} className="w-4 h-4 rounded text-[#cb3327] focus:ring-[#cb3327]" /> 
                            {a}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400 tracking-wider">Lugar</label>
                      <div className="h-[250px] overflow-y-auto space-y-2 pr-2 custom-scrollbar bg-white dark:bg-zinc-900 p-3 rounded-xl border border-gray-200 dark:border-zinc-700">
                        {(LUGARES_TREE as LugarNode[]).map(p => (
                          <div key={p.name} className="space-y-1.5">
                            <label className="flex items-center gap-2 text-[0.95em] font-black text-[#cb3327] dark:text-[#ef4b3a] uppercase cursor-pointer">
                              <input type="checkbox" value={p.name} {...register('lugares')} className="w-4 h-4 rounded text-[#cb3327] focus:ring-[#cb3327]" /> 
                              {p.name}
                            </label>
                            <div className="ml-2 space-y-1.5 border-l-2 border-[#cb3327]/30 dark:border-[#ef4b3a]/30 pl-3">
                              {p.children.map((c: string | LugarNode) => typeof c === 'string' ? (
                                <label key={c} className="flex items-center gap-2 text-[0.9em] cursor-pointer font-bold text-gray-800 dark:text-zinc-200">
                                  <input type="checkbox" value={c} {...register('lugares')} className="w-3.5 h-3.5 rounded text-[#cb3327] focus:ring-[#cb3327]" /> 
                                  {c}
                                </label>
                              ) : (
                                <div key={c.name} className="space-y-1">
                                  <label className="flex items-center gap-2 text-[0.9em] font-bold text-gray-700 dark:text-zinc-300 uppercase cursor-pointer">
                                    <input type="checkbox" value={c.name} {...register('lugares')} className="w-3.5 h-3.5 rounded text-[#cb3327] focus:ring-[#cb3327]" /> 
                                    {c.name}
                                  </label>
                                  <div className="ml-4 grid grid-cols-1 gap-1">
                                    {c.children.filter((s): s is string => typeof s === 'string').map((s) => (
                                      <label key={s} className="flex items-center gap-2 text-[0.85em] cursor-pointer text-gray-700 dark:text-zinc-300">
                                        <input type="checkbox" value={s} {...register('lugares')} className="w-3 h-3 rounded text-[#cb3327] focus:ring-[#cb3327]" /> 
                                        {s}
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-1 md:col-span-3 space-y-1 pt-2">
                      <label className="text-[0.85em] uppercase text-gray-600 dark:text-zinc-400 block font-bold tracking-wider">
                        Justificación de Selección de Áreas (Opcional)
                      </label>
                      <textarea 
                        {...register('justificacion_areas')} 
                        placeholder="Explica por qué esta actividad aporta a las áreas de desarrollo seleccionadas..." 
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 h-20 text-sm bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none transition-colors" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-zinc-700">
                    <div className="col-span-2">
                      <label className="text-[0.85em] uppercase text-gray-600 dark:text-zinc-400 font-bold block mb-1">
                        Objetivos Generales (separados por coma)
                      </label>
                      <CommaSeparatedAutocomplete
                        value={objetivosInput}
                        onChange={(val) => setValue('objetivos_input', val, { shouldDirty: true })}
                        suggestions={sugerencias.objetivos}
                        placeholder="Liderazgo, Trabajo en equipo..."
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 text-sm font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[0.85em] uppercase text-gray-600 dark:text-zinc-400 font-bold block mb-1">
                        Materiales necesarios (separados por coma)
                      </label>
                      <CommaSeparatedAutocomplete
                        value={materialesInput}
                        onChange={(val) => setValue('materiales', val, { shouldDirty: true })}
                        suggestions={sugerencias.materiales}
                        placeholder="Cuerdas, Pañolines..."
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 text-sm font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[0.85em] uppercase text-gray-600 dark:text-zinc-400 font-bold block mb-1">Duración</label>
                      <select 
                        {...register('duracion')} 
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 text-sm font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none"
                      >
                        {DURACIONES.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[0.85em] uppercase text-gray-600 dark:text-zinc-400 font-bold block mb-1">Participantes</label>
                      <select 
                        {...register('cantidad')} 
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 text-sm font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none"
                      >
                        {PARTICIPANTES.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="col-span-2 space-y-1">
                      <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400 block tracking-wider font-display">
                        Variaciones (Usa saltos de línea para separar párrafos)
                      </label>
                      <textarea 
                        {...register('variaciones')} 
                        placeholder="Escribe las variaciones de la actividad..." 
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 h-32 text-sm bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none transition-colors" 
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400 block tracking-wider font-display">
                        Recomendaciones (Usa saltos de línea para separar párrafos)
                      </label>
                      <textarea 
                        {...register('recomendaciones')} 
                        placeholder="Escribe las recomendaciones de seguridad, animación y facilitación..." 
                        className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 h-32 text-sm bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] outline-none transition-colors" 
                      />
                    </div>
                  </div>

                  {/* SECCIÓN DE OBJETIVOS EDUCATIVOS DINÁMICOS */}
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-zinc-700 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-2">
                      <div className="space-y-1">
                        <h2 className="text-[#cb3327] dark:text-[#ef4b3a] font-black text-[1em] uppercase tracking-widest font-display">
                          Objetivos Educativos del Programa
                        </h2>
                        <p className="text-[0.85em] text-gray-600 dark:text-zinc-400 uppercase font-bold italic">
                          Selecciona los objetivos que se trabajan en esta actividad
                        </p>
                      </div>
                      {selectedObjsEd.length > 0 && (
                        <span className="px-3 py-1 bg-[#cb3327] text-white text-[0.85em] font-black rounded-full shadow-md shrink-0 w-fit">
                          {selectedObjsEd.length} SELECCIONADOS
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <input 
                        type="text" 
                        value={searchObj}
                        onChange={e => setSearchObj(e.target.value)}
                        placeholder="🔍 Buscar en los objetivos desplegados..."
                        className="w-full p-3.5 pl-4 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 text-[0.95em] font-bold focus:border-[#cb3327] focus:ring-1 focus:ring-[#cb3327] transition-all outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                      {fetchingObjs ? (
                        <div className="col-span-2 py-10 text-center animate-pulse text-xs font-black uppercase text-gray-500 dark:text-zinc-400">
                          Consultando manuales...
                        </div>
                      ) : objsDisponibles.length > 0 ? (
                        Object.entries(
                          objsDisponibles
                            .filter(o => o.texto_infantil.toLowerCase().includes(searchObj.toLowerCase()) || o.area?.nombre.toLowerCase().includes(searchObj.toLowerCase()))
                            .reduce<Record<string, ObjetivoDisponible[]>>((acc, obj) => {
                              const term = obj.texto_terminal || 'Objetivos Específicos'
                              if (!acc[term]) acc[term] = []
                              acc[term].push(obj)
                              return acc
                            }, {})
                        ).map(([terminal, objs], idx) => (
                          <div key={idx} className="col-span-1 md:col-span-2 flex flex-col gap-3 mt-4 first:mt-0">
                            <h4 className="font-bold text-[0.9em] text-[#cb3327] dark:text-[#ef4b3a] leading-relaxed border-b border-gray-200 dark:border-zinc-700 pb-2 uppercase tracking-widest">
                              🎯 {terminal}
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {objs.map((obj) => {
                                const isSelected = selectedObjsEd.find((s) => s.id === obj.id)
                                const unitColor = typeof obj.unidad?.colores === 'object' && obj.unidad?.colores ? obj.unidad.colores.primario || '#cb3327' : '#cb3327'
                                return (
                                  <div
                                    key={obj.id}
                                    onClick={() => toggleObjEd(obj)}
                                    style={{ borderLeftColor: unitColor }}
                                    className={`p-4 rounded-2xl border-2 border-l-4 cursor-pointer transition-all hover:scale-[1.01] active:scale-95 flex flex-col gap-2 ${
                                      isSelected 
                                        ? 'bg-red-50/90 dark:bg-red-950/40 border-[#cb3327] dark:border-[#ef4b3a] shadow-sm' 
                                        : 'bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-700 hover:border-gray-300 dark:hover:border-zinc-600'
                                    }`}
                                  >
                                    <div className="flex justify-between items-center relative">
                                      <span className="text-[0.8em] font-black uppercase px-2 py-0.5 rounded-md text-white shadow-sm" style={{ backgroundColor: unitColor }}>
                                        {obj.unidad?.nombre}
                                      </span>
                                      <div className="flex items-center gap-2">
                                        {obj.texto_terminal && (
                                          <div className="relative group/tooltip flex items-center justify-center" onClick={(e) => { e.stopPropagation(); toast.info('🎯 OBJETIVO TERMINAL:\n\n' + obj.texto_terminal); }}>
                                            <span className="text-xl cursor-help opacity-60 hover:opacity-100 transition-opacity" title="Ver Objetivo Terminal">🎯</span>
                                            <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:group-hover/tooltip:block w-80 max-w-[90vw] p-5 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-[0.85em] font-bold rounded-2xl shadow-2xl z-[9999] animate-in fade-in zoom-in duration-200 pointer-events-none text-center border border-zinc-700 dark:border-zinc-300 flex flex-col items-center gap-2">
                                              <span className="text-[#ef4b3a] dark:text-[#cb3327] uppercase tracking-widest block text-[0.8em] font-black">🎯 Objetivo Terminal</span>
                                              <p className="leading-relaxed">{obj.texto_terminal}</p>
                                            </div>
                                          </div>
                                        )}
                                        <span className="text-[0.85em] font-black uppercase text-gray-700 dark:text-zinc-300">{obj.area?.nombre}</span>
                                      </div>
                                    </div>
                                    <div className="text-center space-y-2 mt-2">
                                      <p className="text-[0.95em] leading-relaxed font-bold text-gray-900 dark:text-zinc-100 italic">
                                        &ldquo;{obj.texto_infantil}&rdquo;
                                      </p>
                                      {obj.rango_edad && (
                                        <span className="inline-block px-3 py-0.5 rounded-full text-[0.75em] font-black uppercase tracking-widest bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700">
                                          {obj.rango_edad}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-2 py-10 text-center border-2 border-dashed border-gray-200 dark:border-zinc-700 rounded-2xl opacity-60">
                          <p className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">
                            Selecciona al menos una Unidad y una Área para ver los objetivos.
                          </p>
                        </div>
                      )}
                    </div>

                    {selectedObjsEd.length > 0 && (
                      <div className="flex flex-col gap-4 pt-4 border-t border-gray-200 dark:border-zinc-700">
                        <h4 className="font-bold text-[0.9em] text-[#cb3327] dark:text-[#ef4b3a] uppercase tracking-widest">
                          ✍️ Detalles de Objetivos Seleccionados
                        </h4>
                        <div className="grid grid-cols-1 gap-4">
                          {selectedObjsEd.map(o => (
                            <div key={o.id} className="p-4 bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-700 shadow-sm flex flex-col gap-3 relative">
                              <button 
                                type="button" 
                                onClick={() => toggleObjEd(o)} 
                                className="absolute right-4 top-4 text-red-500 hover:text-red-700 text-base font-bold p-1"
                                title="Quitar Objetivo"
                              >
                                ✕
                              </button>
                              <div className="flex items-center gap-2">
                                <span className="text-[0.8em] font-black uppercase px-2 py-0.5 rounded text-white" style={{ backgroundColor: typeof o.unidad?.colores === 'object' && o.unidad?.colores ? o.unidad.colores.primario || '#cb3327' : '#cb3327' }}>
                                  {o.unidad?.nombre}
                                </span>
                                <span className="text-[0.85em] font-black text-gray-700 dark:text-zinc-300 uppercase">
                                  {o.area?.nombre}
                                </span>
                              </div>
                              <p className="font-bold text-[0.95em] italic leading-relaxed text-gray-900 dark:text-zinc-100 pr-6">
                                &ldquo;{o.texto_infantil}&rdquo;
                              </p>
                              <div className="space-y-1">
                                <label className="text-[0.8em] font-black uppercase text-gray-600 dark:text-zinc-400 block">¿Cómo se cumple en esta actividad? (Opcional)</label>
                                <textarea 
                                  value={o.como_se_cumple || ''}
                                  onChange={e => handleComoSeCumpleChange(o.id, e.target.value)}
                                  placeholder="Describe de qué forma esta dinámica ayuda a cumplir este objetivo educativo..." 
                                  className="w-full p-3 rounded-xl border border-gray-300 dark:border-zinc-700 text-sm bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 outline-none focus:border-[#cb3327] font-bold h-16 transition-colors"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(isBiografia || isHistoriaScout) && (
                <div className="p-5 sm:p-6 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-700/80 space-y-4">
                  <h2 className="text-[#cb3327] dark:text-[#ef4b3a] font-black text-[1em] uppercase tracking-widest font-display">
                    {isBiografia ? 'Ficha Biográfica' : 'Ficha Histórica'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {isBiografia ? (
                      <>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">Lugar de Nacimiento</label>
                          <input {...register('lugar_nacimiento')} list="places-list" className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">País de Nacimiento</label>
                          <input {...register('pais_nacimiento')} list="paises-list" className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">Fecha Nacimiento</label>
                          <input type="date" {...register('fecha_nacimiento')} className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">Fecha Defunción</label>
                          <input type="date" {...register('fecha_defuncion')} className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">Lugar del hecho</label>
                          <input {...register('lugar_hecho')} list="places-list" className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">País del hecho</label>
                          <input {...register('pais_hecho')} list="paises-list" className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.85em] font-black uppercase text-gray-600 dark:text-zinc-400">Año del hecho</label>
                          <input type="number" {...register('ano_hecho')} placeholder="YYYY" className="w-full p-3.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 font-bold text-sm focus:border-[#cb3327] outline-none" />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* SunEditor Container */}
              <div className="rounded-2xl overflow-hidden border border-gray-300 dark:border-zinc-700 shadow-sm">
                <SunEditor 
                  setContents={contenido} 
                  onChange={(val) => setValue('contenido', val, { shouldDirty: true })} 
                  setOptions={{ 
                    height: '600', 
                    buttonList: [
                      ['undo', 'redo'], 
                      ['formatBlock', 'font', 'fontSize'], 
                      ['bold', 'underline', 'italic', 'strike'], 
                      ['fontColor', 'hiliteColor'], 
                      ['outdent', 'indent'], 
                      ['align', 'list', 'lineHeight'], 
                      ['table', 'link', 'image'], 
                      ['fullScreen', 'codeView'], 
                      ['preview']
                    ], 
                    defaultStyle: "font-family: var(--font-body); font-size: 1.1rem; line-height: 2;" 
                  }} 
                />
              </div>

              {/* Documentos Adjuntos / Descargas */}
              <div className="p-5 sm:p-6 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-700/80 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-display font-bold text-gray-900 dark:text-zinc-100 uppercase my-0 flex items-center gap-2">
                    📥 Documentos Adjuntos / Descargas
                  </h3>
                  <button
                    type="button"
                    onClick={addDescarga}
                    className="px-4 py-2 bg-[#cb3327] hover:bg-[#b52d22] text-white font-bold text-[0.8em] rounded-xl shadow-md transition-all uppercase cursor-pointer"
                  >
                    + Agregar Descarga
                  </button>
                </div>
                {descargas.length === 0 ? (
                  <p className="text-[0.85em] text-gray-500 dark:text-zinc-400 font-bold italic uppercase">
                    No hay archivos adjuntos para descargar en este artículo.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {descargas.map((d, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-700 relative shadow-sm">
                        <button
                          type="button"
                          onClick={() => removeDescarga(idx)}
                          className="absolute right-3 top-3 text-red-500 hover:text-red-700 font-bold text-sm cursor-pointer p-1"
                          title="Quitar descarga"
                        >
                          ✕
                        </button>
                        <div className="space-y-1">
                          <label className="text-[0.8em] font-black uppercase text-gray-600 dark:text-zinc-400 block font-bold">
                            Nombre del Documento
                          </label>
                          <input
                            type="text"
                            value={d.nombre}
                            onChange={(e) => handleDescargaChange(idx, 'nombre', e.target.value)}
                            placeholder="Ej: Reglamento del juego, Póliza de seguro..."
                            className="w-full p-3 rounded-xl border border-gray-300 dark:border-zinc-700 text-sm bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 font-bold focus:border-[#cb3327] outline-none"
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.8em] font-black uppercase text-gray-600 dark:text-zinc-400 block font-bold">
                            URL del Archivo / Documento
                          </label>
                          <input
                            type="text"
                            value={d.url}
                            onChange={(e) => handleDescargaChange(idx, 'url', e.target.value)}
                            placeholder="Ej: https://raw.githubusercontent.com/...pdf"
                            className="w-full p-3 rounded-xl border border-gray-300 dark:border-zinc-700 text-sm bg-gray-50 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 font-bold focus:border-[#cb3327] outline-none"
                            required
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar Column */}
            <div className="space-y-4">
              {/* Imagen Destacada */}
              <div className="p-4 sm:p-5 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-700/80 space-y-3">
                <h3 className="text-[0.9em] font-black text-gray-900 dark:text-zinc-100 uppercase tracking-widest font-display">
                  Imagen Destacada
                </h3>
                <div className="flex bg-gray-200 dark:bg-zinc-900 p-1 rounded-xl mb-3 border border-gray-300 dark:border-zinc-700">
                  <button 
                    type="button" 
                    onClick={() => setImageMode('url')} 
                    className={`flex-1 py-1.5 text-[0.85em] font-black uppercase rounded-lg transition-all ${
                      imageMode === 'url' ? 'bg-[#cb3327] text-white shadow-md' : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    🔗 URL
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setImageMode('upload')} 
                    className={`flex-1 py-1.5 text-[0.85em] font-black uppercase rounded-lg transition-all ${
                      imageMode === 'upload' ? 'bg-[#cb3327] text-white shadow-md' : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    📸 Subir
                  </button>
                </div>
                {imageMode === 'url' ? (
                  <input 
                    {...register('imagen_destacada')} 
                    className="w-full p-3 rounded-xl border border-gray-300 dark:border-zinc-700 text-sm mb-3 bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 focus:border-[#cb3327] outline-none" 
                    placeholder="https://..." 
                  />
                ) : (
                  <div className="space-y-3 mb-3">
                    <button 
                      type="button" 
                      disabled={uploading} 
                      onClick={() => fileInputRef.current?.click()} 
                      className={`w-full py-4 border-2 border-dashed border-gray-300 dark:border-zinc-600 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-white dark:hover:bg-zinc-900 transition-all ${uploading ? 'animate-pulse opacity-50' : ''}`}
                    >
                      <span className="text-3xl">{uploading ? '⏳' : '📤'}</span>
                      <span className="text-[0.85em] font-black uppercase text-gray-700 dark:text-zinc-300">
                        {uploading ? 'Subiendo...' : 'Seleccionar Archivo'}
                      </span>
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
                    {currentImage && (
                      <button 
                        type="button" 
                        onClick={() => setValue('imagen_destacada', '')} 
                        className="text-[0.8em] font-black text-red-600 dark:text-red-400 uppercase tracking-widest hover:underline block mx-auto cursor-pointer"
                      >
                        ✕ Eliminar foto subida
                      </button>
                    )}
                  </div>
                )}
                {currentImage && (
                  <div className="relative rounded-xl overflow-hidden shadow-lg border border-gray-200 dark:border-zinc-700 animate-in fade-in zoom-in duration-300">
                    <img src={currentImage} className="w-full h-auto object-cover max-h-48" alt="Preview" />
                  </div>
                )}
              </div>

              {/* Categorías */}
              <div className="p-4 sm:p-5 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-700/80 space-y-3">
                <h3 className="text-[0.9em] font-black text-gray-900 dark:text-zinc-100 uppercase tracking-widest font-display">
                  Categorías
                </h3>
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                  {categorias.filter(c => !c.parent_id && !['áreas de desarrollo', 'unidades', 'lugar de la actividad', 'duración de la actividad', 'cantidad de participantes'].includes(c.nombre.toLowerCase())).map(parent => (
                    <div key={parent.id} className="space-y-1.5">
                      <label className="flex items-center gap-2 cursor-pointer font-bold text-[0.9em] text-gray-900 dark:text-zinc-100 hover:text-[#cb3327] dark:hover:text-[#ef4b3a] transition-colors">
                        <input 
                          type="checkbox" 
                          checked={selectedCatIds.includes(parent.id.toString())} 
                          onChange={(e) => handleCatChange(parent.id, e.target.checked)} 
                          className="w-4 h-4 rounded text-[#cb3327] focus:ring-[#cb3327]" 
                        /> 
                        {parent.nombre}
                      </label>
                      <div className="ml-2 space-y-1.5 border-l-2 border-gray-200 dark:border-zinc-700 pl-3">
                        {categorias.filter(c => c.parent_id === parent.id).map(child => (
                          <div key={child.id} className="space-y-1">
                            <label className="flex items-center gap-2 cursor-pointer text-[0.85em] text-gray-700 dark:text-zinc-300 hover:text-black dark:hover:text-white font-bold transition-colors">
                              <input 
                                type="checkbox" 
                                checked={selectedCatIds.includes(child.id.toString())} 
                                onChange={(e) => handleCatChange(child.id, e.target.checked)} 
                                className="w-3.5 h-3.5 rounded text-[#cb3327] focus:ring-[#cb3327]" 
                              /> 
                              {child.nombre}
                            </label>
                            <div className="ml-2 space-y-1 border-l border-gray-200 dark:border-zinc-700 pl-3">
                              {categorias.filter(c => c.parent_id === child.id).map(grandChild => (
                                <label key={grandChild.id} className="flex items-center gap-2 cursor-pointer text-[0.8em] text-gray-600 dark:text-zinc-400 hover:text-[#cb3327] dark:hover:text-[#ef4b3a] transition-colors italic">
                                  <input 
                                    type="checkbox" 
                                    checked={selectedCatIds.includes(grandChild.id.toString())} 
                                    onChange={(e) => handleCatChange(grandChild.id, e.target.checked)} 
                                    className="w-3.5 h-3.5 rounded text-[#cb3327] focus:ring-[#cb3327]" 
                                  /> 
                                  {grandChild.nombre}
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Etiquetas */}
              <div className="p-4 sm:p-5 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-700/80 space-y-2">
                <h3 className="text-[0.9em] font-black text-gray-900 dark:text-zinc-100 uppercase tracking-widest font-display">
                  Etiquetas
                </h3>
                <CommaSeparatedAutocomplete
                  value={etiquetasInput}
                  onChange={(val) => setValue('etiquetas_input', val, { shouldDirty: true })}
                  suggestions={sugerencias.etiquetas}
                  placeholder="ej: campamento, fogata..."
                  className="w-full p-3 rounded-xl border border-gray-300 dark:border-zinc-700 text-sm bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-bold focus:border-[#cb3327] outline-none"
                />
              </div>

              <button 
                type="submit" 
                disabled={loading} 
                className="w-full py-5 bg-[#cb3327] hover:bg-[#b52d22] text-white font-black uppercase rounded-2xl shadow-xl hover:brightness-110 active:scale-95 transition-all tracking-widest font-display text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '⌛ Creando...' : '🚀 Publicar Artículo'}
              </button>
            </div>
          </form>

          <datalist id="places-list">{sugerencias.lugares.map(l => <option key={l} value={l} />)}</datalist>
          <datalist id="paises-list">{sugerencias.paises.map(p => <option key={p} value={p} />)}</datalist>
        </div>
      </main>
    </div>
  )
}
