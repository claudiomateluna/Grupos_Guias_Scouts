'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { isDirectivo, isNNJ, isDirectivaPadres, getRoleIds, Rol } from '@/lib/roles'
import { fetchLinkedFichas, linkFichasToAcuerdo } from '@/services/dashboardService'
import SelectorFichasActividad from '@/components/dashboard/unidad/SelectorFichasActividad'
import type { Perfil, Acta } from '@/types'
import { toast } from 'sonner';

interface DashModActaCrearProps {
  isOpen: boolean
  onClose: () => void
  perfil: Perfil
  miembrosUnidad: Perfil[]
  onSuccess: () => void
  editingActa?: Acta | null
}

interface TemaData {
  titulo: string
  descripcion: string
  conclusiones: string
  duracion_estimada: number
  duracion_real: number
}

interface AcuerdoData {
  titulo: string
  descripcion: string
  responsable_id: string
  fecha_compromiso: string
  prioridad: string
  estado?: string
  es_actividad_grupal?: boolean
}

interface ActaData {
  tipo: string
  fecha: string
  resumen: string
  confidencialidad: string
  proxima_reunion: string
  observaciones_finales: string
  asistencia: Record<string, string>
  roles_participantes: Record<string, string>
  temas: TemaData[]
  acuerdos: AcuerdoData[]
}

const TIPOS_ACTA = [
  'Consejo de Unidad', 
  'Reunión de Sábado', 
  'Comité de Padres', 
  'Reunión de Apoderados', 
  'Consejo de Grupo'
]

const NIVELES_CONFIDENCIALIDAD = ['Pública', 'Pública Interna', 'Restringida', 'Confidencial']
const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Urgente']
const ROLES_REUNION = ['Asistente', 'Invitado', 'Tomador de Notas', 'Owner']

export default function DashModActaCrear({ isOpen, onClose, perfil, miembrosUnidad, onSuccess, editingActa }: DashModActaCrearProps) {
  const [saving, setSaving] = useState(false)
  const [participantes, setParticipantes] = useState<Perfil[]>([])
  const [allMiembros, setAllMiembros] = useState<Perfil[]>([])
  const [fichasPorAcuerdo, setFichasPorAcuerdo] = useState<Record<number, string[]>>({})

  const getTiposDisponibles = () => {
    if (isDirectivo(perfil)) return TIPOS_ACTA
    if (isNNJ(perfil)) return ['Consejo de Unidad']
    if (isDirectivaPadres(perfil)) return ['Comité de Padres', 'Reunión de Apoderados', 'Consejo de Grupo']
    return []
  }

  const tiposDisponibles = getTiposDisponibles()
  
  const [actaData, setActaData] = useState<ActaData>({
    tipo: '',
    fecha: new Date().toISOString().split('T')[0],
    resumen: '',
    confidencialidad: 'Pública Interna',
    proxima_reunion: '',
    observaciones_finales: '',
    asistencia: {}, 
    roles_participantes: {}, 
    temas: [{ titulo: '', descripcion: '', conclusiones: '', duracion_estimada: 15, duracion_real: 15 }],
    acuerdos: []
  })

  useEffect(() => {
    if (!isOpen) return
    const loadGlobal = async () => {
      const { data } = await supabase.from('perfiles').select('id, nombres, apellidos').not('rol_id', 'in', `(${getRoleIds('nnj').join(',')})`).neq('estado', 'inactivo').order('nombres')
      setAllMiembros((data as unknown as Perfil[]) || [])
    }
    loadGlobal()
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !perfil) return
    
    const loadData = async () => {
      if (editingActa) {
        const [p, t, a] = await Promise.all([
          supabase.from('acta_participantes').select('*, perfiles(*)').eq('acta_id', editingActa.id),
          supabase.from('acta_temas').select('*').eq('acta_id', editingActa.id).order('orden'),
          supabase.from('acta_acuerdos').select('*').eq('acta_id', editingActa.id)
        ])

        const asisMap: Record<string, string> = {}
        const rolesMap: Record<string, string> = {}
        const listP: Perfil[] = []

        p.data?.forEach(part => {
          asisMap[part.perfil_id] = part.asistencia
          rolesMap[part.perfil_id] = part.rol_en_reunion
          if (part.perfiles) listP.push(part.perfiles)
        })

        const uniqueP = Array.from(new Map(listP.map(m => [m.id, m])).values())

        setParticipantes(uniqueP)
        setActaData({
          tipo: editingActa.tipo || '',
          fecha: editingActa.fecha,
          resumen: editingActa.resumen || '',
          confidencialidad: editingActa.confidencialidad || '',
          proxima_reunion: editingActa.proxima_reunion || '',
          observaciones_finales: editingActa.observaciones_finales || '',
          asistencia: asisMap,
          roles_participantes: rolesMap,
          temas: t.data?.length ? t.data : [{ titulo: '', descripcion: '', conclusiones: '', duracion_estimada: 15, duracion_real: 15 }],
          acuerdos: a.data || []
        })

        // Load existing ficha links for acuerdos with es_actividad_grupal
        if (a.data && a.data.length > 0) {
          const linkedMap: Record<number, string[]> = {}
          await Promise.all(
            a.data.map(async (acuerdo: any, idx: number) => {
              if (acuerdo.es_actividad_grupal) {
                const fichas = await fetchLinkedFichas(acuerdo.id)
                if (fichas.length > 0) {
                  linkedMap[idx] = fichas.map(f => f.id)
                }
              }
            })
          )
          if (Object.keys(linkedMap).length > 0) {
            setFichasPorAcuerdo(linkedMap)
          }
        }
      } else {
        const defaultType = tiposDisponibles[0] || 'Consejo de Unidad'
        setActaData((prev: ActaData) => ({
          ...prev,
          tipo: defaultType,
          fecha: new Date().toISOString().split('T')[0],
          resumen: '',
          proxima_reunion: '',
          observaciones_finales: '',
          temas: [{ titulo: '', descripcion: '', conclusiones: '', duracion_estimada: 15, duracion_real: 15 }],
          acuerdos: []
        }))
        await updateParticipantsByType(defaultType)
      }
    }
    loadData()
  }, [isOpen, editingActa?.id])

  const updateParticipantsByType = async (tipo: string) => {
    if (!perfil) return
    const [adminsResult, typeResult] = await Promise.all([
      tipo === 'Consejo de Unidad' && perfil.unidad_id
        ? supabase.from('perfiles').select('*, roles(name)').eq('unidad_id', String(perfil.unidad_id)).neq('estado', 'inactivo')
        : supabase.from('perfiles').select('*, roles(name)').in('rol_id', getRoleIds('directivos')).neq('estado', 'inactivo'),
      (async () => {
        if (tipo === 'Consejo de Unidad') {
          if (!perfil.unidad_id) return []
          const { data } = await supabase.from('perfiles').select('*, roles(name)').eq('unidad_id', String(perfil.unidad_id)).neq('estado', 'inactivo')
          return data || []
        } else if (tipo === 'Reunión de Sábado') {
          const { data } = await supabase.from('perfiles').select('*, roles(name)').in('rol_id', getRoleIds('directivos')).neq('estado', 'inactivo')
          return data || []
        } else if (tipo === 'Comité de Padres') {
          const { data } = await supabase.from('perfiles').select('*, roles(name)').in('rol_id', getRoleIds('directivaPadres')).neq('estado', 'inactivo')
          return data || []
        } else if (tipo === 'Reunión de Apoderados') {
          const { data } = await supabase.from('perfiles').select('*, roles(name)').in('rol_id', [...getRoleIds('directivaPadres'), Rol.Apoderado]).neq('estado', 'inactivo')
          return data || []
        } else if (tipo === 'Consejo de Grupo') {
          const { data } = await supabase.from('perfiles').select('*, roles(name)').in('rol_id', [...getRoleIds('dirigentes'), ...getRoleIds('directivaPadres')]).neq('estado', 'inactivo')
          return data || []
        }
        return []
      })()
    ])

    const listAdmins = adminsResult.data || []
    const p = typeResult || []

    const up = Array.from(new Map([...p, ...listAdmins].map(m => [m.id, m])).values())
    setParticipantes(up)
    const asis: Record<string, string> = {}; const rolesP: Record<string, string> = {};
    up.forEach(m => { asis[m.id] = 'Ausente'; rolesP[m.id] = 'Asistente'; })
    setActaData((prev: ActaData) => ({ ...prev, asistencia: asis, roles_participantes: rolesP }))
  }

  useEffect(() => {
    if (!isOpen || editingActa || !perfil || !actaData.tipo) return
    updateParticipantsByType(actaData.tipo)
  }, [actaData.tipo])

  if (!isOpen) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const algunPresente = Object.values(actaData.asistencia).some(v => v === 'Presente' || v === 'Remoto')
    const estadoActa = algunPresente ? 'Aprobada' : 'Borrador'

    setSaving(true)

    if (typeof window !== 'undefined' && !navigator.onLine) {
      if (editingActa) {
        toast.warning('La edición offline de actas no está soportada todavía. Por favor, edita cuando tengas conexión.')
        setSaving(false)
        return
      }

      const actaPayload = {
        tipo: actaData.tipo,
        fecha: actaData.fecha,
        resumen: actaData.resumen,
        confidencialidad: actaData.confidencialidad,
        unidad_id: actaData.tipo === 'Consejo de Unidad' ? perfil.unidad_id : null,
        proxima_reunion: actaData.proxima_reunion || null,
        observaciones_finales: actaData.observaciones_finales,
        estado: estadoActa,
        ingresado_por: perfil.id
      }

      const temasPayload = actaData.temas
        .filter((t: TemaData) => (t.titulo && t.titulo.trim() !== '') || (t.descripcion && t.descripcion.trim() !== '') || (t.conclusiones && t.conclusiones.trim() !== ''))
        .map((t: TemaData) => ({
          titulo: t.titulo?.trim() || 'Sin título',
          descripcion: t.descripcion || '',
          conclusiones: t.conclusiones || '',
          duracion_estimada: t.duracion_estimada || 0,
          duracion_real: t.duracion_real || 0
        }))

      const partPayload = participantes.map(m => ({
        perfil_id: m.id,
        rol_en_reunion: actaData.roles_participantes[m.id] || 'Asistente',
        asistencia: actaData.asistencia[m.id] || 'Ausente'
      }))

      const acPayload = actaData.acuerdos
        .filter((a: AcuerdoData) => a.titulo && a.titulo.trim() !== '')
        .map((a: AcuerdoData, filteredIdx: number) => {
          // Find original index to map fichasPorAcuerdo
          let origIdx = -1
          let count = -1
          for (let j = 0; j < actaData.acuerdos.length; j++) {
            if (actaData.acuerdos[j].titulo && actaData.acuerdos[j].titulo.trim() !== '') {
              count++
              if (count === filteredIdx) { origIdx = j; break }
            }
          }
          return {
            titulo: a.titulo.trim(),
            descripcion: a.descripcion || '',
            responsable_id: (a.responsable_id && a.responsable_id !== '') ? a.responsable_id : null,
            fecha_compromiso: (a.fecha_compromiso && a.fecha_compromiso !== '') ? a.fecha_compromiso : null,
            prioridad: a.prioridad || 'Media',
            estado: a.estado || 'Abierta',
            es_actividad_grupal: !!a.es_actividad_grupal,
            fichas_vinculadas: (origIdx >= 0 && a.es_actividad_grupal) ? (fichasPorAcuerdo[origIdx] || []) : []
          }
        })

      try {
        const { outboxService } = await import('@/lib/outbox-service')
        await outboxService.enqueue('actas_completo', 'INSERT', {
          payload: actaPayload,
          temas: temasPayload,
          participantes: partPayload,
          acuerdos: acPayload
        })
        toast.info('Sin conexión: El acta se guardó en la cola local de pendientes y se sincronizará automáticamente al recuperar internet.')
        onSuccess()
        onClose()
      } catch (err: unknown) {
        toast.error('Error al encolar acta offline: ' + (err instanceof Error ? err.message : String(err)))
      } finally {
        setSaving(false)
      }
      return
    }
    
    try {
      let currentActaId = editingActa?.id
      const payload = {
        tipo: actaData.tipo,
        fecha: actaData.fecha,
        resumen: actaData.resumen,
        confidencialidad: actaData.confidencialidad,
        unidad_id: actaData.tipo === 'Consejo de Unidad' ? perfil.unidad_id : null,
        proxima_reunion: actaData.proxima_reunion || null,
        observaciones_finales: actaData.observaciones_finales,
        estado: estadoActa
      }

      if (!currentActaId) {
        const codigo = `ACT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
        const { data: acta, error } = await supabase.from('actas').insert({ ...payload, codigo, ingresado_por: perfil.id }).select().single()
        if (error) throw error
        currentActaId = acta.id
      } else {
        const { error } = await supabase.from('actas').update(payload).eq('id', currentActaId)
        if (error) throw error
      }

      const temasParaGuardar = actaData.temas
        .filter((t: TemaData) => (t.titulo && t.titulo.trim() !== '') || (t.descripcion && t.descripcion.trim() !== '') || (t.conclusiones && t.conclusiones.trim() !== ''))
        .map((t: TemaData, i: number) => ({
          acta_id: currentActaId,
          titulo: t.titulo?.trim() || 'Sin título',
          descripcion: t.descripcion || '',
          conclusiones: t.conclusiones || '',
          duracion_estimada: t.duracion_estimada || 0,
          duracion_real: t.duracion_real || 0,
          orden: i
        }))

      await supabase.from('acta_temas').delete().eq('acta_id', currentActaId)
      if (temasParaGuardar.length > 0) {
        const { error: teErr } = await supabase.from('acta_temas').insert(temasParaGuardar)
        if (teErr) throw new Error('Temas: ' + teErr.message)
      }

      await supabase.from('acta_participantes').delete().eq('acta_id', currentActaId)
      const pToIns = participantes.map(m => ({
        acta_id: currentActaId, perfil_id: m.id,
        rol_en_reunion: actaData.roles_participantes[m.id] || 'Asistente',
        asistencia: actaData.asistencia[m.id] || 'Ausente'
      }))
      const { error: pErr } = await supabase.from('acta_participantes').insert(pToIns)
      if (pErr) throw new Error('Asistencia: ' + pErr.message)

      const { data: oldF } = await supabase.from('acta_firmas').select('*').eq('acta_id', currentActaId)
      const signed = new Map(oldF?.filter(f => f.firmado).map(f => [f.perfil_id, f.fecha_firma]) || [])
      await supabase.from('acta_firmas').delete().eq('acta_id', currentActaId)
      
      const invitadosObligatorios = participantes.filter(m => actaData.asistencia[m.id] !== 'No Invitado')
      if (invitadosObligatorios.length > 0) {
        const fToIns = invitadosObligatorios.map(m => ({
          acta_id: currentActaId, perfil_id: m.id,
          firmado: signed.has(m.id),
          fecha_firma: signed.get(m.id) || null
        }))
        const { error: fErr } = await supabase.from('acta_firmas').insert(fToIns)
        if (fErr) throw new Error('Firmas: ' + fErr.message)
      }

      // Track original indices so we can map back to fichasPorAcuerdo
      const filteredAcuerdos: Array<{ acuerdo: AcuerdoData; origIdx: number }> = []
      actaData.acuerdos.forEach((a, idx) => {
        if (a.titulo && a.titulo.trim() !== '') {
          filteredAcuerdos.push({ acuerdo: a, origIdx: idx })
        }
      })

      const acToIns = filteredAcuerdos.map(({ acuerdo: a }) => ({
          acta_id: currentActaId, 
          titulo: a.titulo.trim(), 
          descripcion: a.descripcion || '',
          responsable_id: (a.responsable_id && a.responsable_id !== '') ? a.responsable_id : null,
          fecha_compromiso: (a.fecha_compromiso && a.fecha_compromiso !== '') ? a.fecha_compromiso : null,
          prioridad: a.prioridad || 'Media', 
          estado: a.estado || 'Abierta',
          es_actividad_grupal: !!a.es_actividad_grupal
        }))
      
      if (acToIns.length > 0) {
        await supabase.from('acta_acuerdos').delete().eq('acta_id', currentActaId)
        
        const { data: insData, error: acErr } = await supabase.from('acta_acuerdos').insert(acToIns).select()
        if (acErr) throw new Error('Error en Acuerdos: ' + acErr.message)
        
        // Link fichas de actividad for acuerdos grupales
        for (let fi = 0; fi < filteredAcuerdos.length; fi++) {
          const { acuerdo: origAcuerdo, origIdx } = filteredAcuerdos[fi]
          if (origAcuerdo.es_actividad_grupal && insData?.[fi]) {
            const selectedFichas = fichasPorAcuerdo[origIdx] || []
            if (selectedFichas.length > 0) {
              await linkFichasToAcuerdo(insData[fi].id, selectedFichas)
            }
          }
        }
        
        toast.success(`ÉXITO: Se guardaron ${insData?.length} acuerdos para esta sesión.`)
      } else {
        toast.info('AVISO: No se detectaron acuerdos con título. La lista de compromisos quedará vacía.')
      }

      if (invitadosObligatorios.length > 0) {
        let msg = ''
        if (!editingActa) {
          msg = `Se ha creado el acta (${actaData.tipo}) del ${actaData.fecha}. Revisa y firma en el panel.`
        } else {
          const changedFields: string[] = []
          if (editingActa.tipo !== actaData.tipo) changedFields.push('Tipo')
          if (editingActa.fecha !== actaData.fecha) changedFields.push('Fecha')
          if (editingActa.resumen !== actaData.resumen) changedFields.push('Resumen')
          if (editingActa.confidencialidad !== actaData.confidencialidad) changedFields.push('Confidencialidad')
          if (editingActa.observaciones_finales !== actaData.observaciones_finales) changedFields.push('Observaciones finales')
          const changesText = changedFields.length > 0 ? changedFields.join(', ') : 'Detalles'
          msg = `Se ha editado el acta ${editingActa.codigo} (${actaData.tipo}) del ${actaData.fecha}. Cambios realizados en: ${changesText}.`
        }

        const notifs = invitadosObligatorios.map(m => ({
          perfil_id: m.id,
          mensaje: msg,
          tipo: 'sistema',
          link_url: '/panel'
        }))

        await supabase.from('notificaciones').insert(notifs)
      }

      toast.success('¡Todo listo! El acta y sus componentes se guardaron correctamente.')
      onSuccess(); onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error 
        ? err.message 
        : (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string')
          ? (err as { message: string }).message
          : (err && typeof err === 'object' && 'error_description' in err && typeof (err as { error_description: unknown }).error_description === 'string')
            ? (err as { error_description: string }).error_description
            : (err && typeof err === 'object')
              ? JSON.stringify(err)
              : String(err)
      const isNetworkError = msg.includes('fetch') || msg.includes('Network') || (err as { status?: number }).status === 0;
      if (isNetworkError && !editingActa) {
        console.warn('Fallo el guardado online del acta por error de red. Encolando en outbox...', err)
        try {
          const actaPayload = {
            tipo: actaData.tipo,
            fecha: actaData.fecha,
            resumen: actaData.resumen,
            confidencialidad: actaData.confidencialidad,
            unidad_id: actaData.tipo === 'Consejo de Unidad' ? perfil.unidad_id : null,
            proxima_reunion: actaData.proxima_reunion || null,
            observaciones_finales: actaData.observaciones_finales,
            estado: estadoActa,
            ingresado_por: perfil.id
          }

          const temasPayload = actaData.temas
            .filter((t: TemaData) => (t.titulo && t.titulo.trim() !== '') || (t.descripcion && t.descripcion.trim() !== '') || (t.conclusiones && t.conclusiones.trim() !== ''))
            .map((t: TemaData) => ({
              titulo: t.titulo?.trim() || 'Sin título',
              descripcion: t.descripcion || '',
              conclusiones: t.conclusiones || '',
              duracion_estimada: t.duracion_estimada || 0,
              duracion_real: t.duracion_real || 0
            }))

          const partPayload = participantes.map(m => ({
            perfil_id: m.id,
            rol_en_reunion: actaData.roles_participantes[m.id] || 'Asistente',
            asistencia: actaData.asistencia[m.id] || 'Ausente'
          }))

          const acPayload = actaData.acuerdos
            .filter((a: AcuerdoData) => a.titulo && a.titulo.trim() !== '')
            .map((a: AcuerdoData, filteredIdx: number) => {
              let origIdx = -1
              let count = -1
              for (let j = 0; j < actaData.acuerdos.length; j++) {
                if (actaData.acuerdos[j].titulo && actaData.acuerdos[j].titulo.trim() !== '') {
                  count++
                  if (count === filteredIdx) { origIdx = j; break }
                }
              }
              return {
                titulo: a.titulo.trim(),
                descripcion: a.descripcion || '',
                responsable_id: (a.responsable_id && a.responsable_id !== '') ? a.responsable_id : null,
                fecha_compromiso: (a.fecha_compromiso && a.fecha_compromiso !== '') ? a.fecha_compromiso : null,
                prioridad: a.prioridad || 'Media',
                estado: a.estado || 'Abierta',
                es_actividad_grupal: !!a.es_actividad_grupal,
                fichas_vinculadas: (origIdx >= 0 && a.es_actividad_grupal) ? (fichasPorAcuerdo[origIdx] || []) : []
              }
            })

          const { outboxService } = await import('@/lib/outbox-service')
          await outboxService.enqueue('actas_completo', 'INSERT', {
            payload: actaPayload,
            temas: temasPayload,
            participantes: partPayload,
            acuerdos: acPayload
          })
          toast.error('Error de conexión: El acta se guardó localmente en la cola de pendientes y se sincronizará automáticamente al recuperar internet.')
          onSuccess(); onClose();
          return
        } catch (e: unknown) {
          const subMsg = e instanceof Error 
            ? e.message 
            : (e && typeof e === 'object' && 'message' in e && typeof (e as { message: unknown }).message === 'string')
              ? (e as { message: string }).message
              : (e && typeof e === 'object')
                ? JSON.stringify(e)
                : String(e)
          toast.error('FALLO CRÍTICO: ' + subMsg)
        }
      } else {
        toast.error('FALLO CRÍTICO: ' + msg)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-pclr2 dark:bg-pdclr2 backdrop-blur-sm z-[100] flex items-center justify-center p-2 animate-in fade-in duration-300 text-[1em]">
      <div className="bg-pclr1 dark:bg-pdclr1 w-full sm:max-w-screen-sm md:max-w-screen-md lg:max-w-screen-lg rounded-l-[1rem] p-4 shadow-2xl overflow-y-auto max-h-[95vh]">
        <div className="flex justify-between items-center mb-4 border-b pb-4">
          <h2 className="text-3xl font-bold font-display uppercase text-pclr6 tracking-tighter">
            {editingActa ? `Editando: ${editingActa.codigo}` : 'Nueva Acta de Sesión'}
          </h2>
          <button onClick={onClose} className="text-2xl opacity-40 hover:opacity-100 hover:text-pclr4 dark:hover:text-pdclr4 dark:text-pdclr4 font-bold">✕</button>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h3 className="font-bold uppercase text-[1em] opacity-40 border-b pb-2 tracking-widest font-slab">Encabezado</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[0.8em] uppercase font-bold opacity-60">Tipo</label>
                  <select value={actaData.tipo} onChange={e => setActaData({...actaData, tipo: e.target.value})} className="w-full p-2 rounded-[0.6em] border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 uppercase text-[1em] font-bold">
                    {tiposDisponibles.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[0.8em] uppercase font-bold opacity-60">Fecha</label>
                  <input type="date" value={actaData.fecha} onChange={e => setActaData({...actaData, fecha: e.target.value})} className="w-full p-2 rounded-[0.6em] border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-[1em] font-bold" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[0.8em] uppercase font-bold opacity-60">Confidencialidad</label>
                <select value={actaData.confidencialidad} onChange={e => setActaData({...actaData, confidencialidad: e.target.value})} className="w-full p-2 rounded-[0.6em] border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 text-[1em] uppercase font-bold">
                  {NIVELES_CONFIDENCIALIDAD.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[0.8em] uppercase font-bold opacity-60">Resumen (Agenda General)</label>
                <textarea placeholder="Propósito de la sesión..." value={actaData.resumen} onChange={e => setActaData({...actaData, resumen: e.target.value})} className="w-full p-2 rounded-[0.6em] border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 h-24 text-[1em] font-bold" />
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center border-b pb-2">
                <h3 className="font-bold uppercase text-[1em] opacity-40 tracking-widest font-slab">Asistentes</h3>
                <div className="relative">
                  <select 
                    onChange={(e) => {
                      const selected = allMiembros.find(m => m.id === e.target.value)
                      if (selected) {
                        if (participantes.some(p => p.id === selected.id)) {
                          toast.info('Esta persona ya está en la lista.')
                        } else {
                          setParticipantes([...participantes, selected])
                          setActaData((prev: ActaData) => ({
                            ...prev,
                            asistencia: { ...prev.asistencia, [selected.id]: 'Ausente' },
                            roles_participantes: { ...prev.roles_participantes, [selected.id]: 'Asistente' }
                          }))
                        }
                      }
                      e.target.value = ''
                    }}
                    className="p-2 bg-pclr6 text-pclr12 rounded-xl text-[0.8em] font-bold uppercase cursor-pointer hover:brightness-110 shadow-md outline-none"
                  >
                    <option value="">➕ INVITAR PERSONA</option>
                    {allMiembros
                      .filter(m => !participantes.some(p => p.id === m.id))
                      .map(m => (
                        <option key={m.id} value={m.id}>{m.nombres} {m.apellidos}</option>
                      ))
                    }
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 max-h-[350px] overflow-y-auto pr-2">
                {participantes.map(m => (
                  <div key={m.id} className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-pclr3 dark:bg-pdclr3 rounded-[0.6em] border border-transparent hover:border-pclr6 relative group">
                    <button 
                      type="button" 
                      onClick={() => setParticipantes(participantes.filter(p => p.id !== m.id))}
                      className="absolute -top-1 -right-1 bg-pclr10 dark:bg-pdclr10 text-pclr12 dark:text-pdclr12 w-5 h-5 rounded-full text-[0.8em] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    >
                      ✕
                    </button>
                    <span className="truncate text-[1em] self-center font-bold">{m.nombres} {m.apellidos}</span>
                    <select value={actaData.roles_participantes[m.id] || 'Asistente'} onChange={e => setActaData({...actaData, roles_participantes: {...actaData.roles_participantes, [m.id]: e.target.value}})} className="text-[0.8em] rounded-[0.6em] px-2 py-1 bg-pclr3 dark:bg-pdclr3 border dark:border-pdclr13 font-bold">
                      {ROLES_REUNION.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <select 
                      value={actaData.asistencia[m.id] || 'Ausente'} 
                      onChange={e => setActaData({...actaData, asistencia: {...actaData.asistencia, [m.id]: e.target.value}})} 
                      className={`text-[0.8em] font-bold rounded-[0.6em] px-2 py-1 border-none uppercase cursor-pointer outline-none transition-colors ${
                        actaData.asistencia[m.id] === 'Presente' ? 'bg-pclr6 text-white dark:bg-pdclr6 dark:text-white' : 
                        actaData.asistencia[m.id] === 'Remoto' ? 'bg-blue-600 text-white dark:bg-blue-700 dark:text-white' :
                        actaData.asistencia[m.id] === 'Justificado' ? 'bg-amber-600 text-white dark:bg-amber-700 dark:text-white' :
                        actaData.asistencia[m.id] === 'No Invitado' ? 'bg-gray-200 text-gray-800 dark:bg-neutral-700 dark:text-gray-100' :
                        'bg-red-600 text-white dark:bg-red-700 dark:text-white'
                      }`}
                    >
                      <option value="Ausente" className="bg-white dark:bg-neutral-800 text-gray-900 dark:text-gray-100">Ausente</option>
                      <option value="Presente" className="bg-white dark:bg-neutral-800 text-gray-900 dark:text-gray-100">Presente</option>
                      <option value="Remoto" className="bg-white dark:bg-neutral-800 text-gray-900 dark:text-gray-100">Remoto</option>
                      <option value="Justificado" className="bg-white dark:bg-neutral-800 text-gray-900 dark:text-gray-100">Justificado</option>
                      <option value="No Invitado" className="bg-white dark:bg-neutral-800 text-gray-900 dark:text-gray-100">No Invitado</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold uppercase text-[1em] opacity-40 border-b pb-2 tracking-widest font-slab">Agenda y Desarrollo</h3>
            <div className="space-y-3">
              {actaData.temas.map((t: TemaData, i: number) => (
                <div key={i} className="p-2 bg-pclr3 dark:bg-pdclr3 rounded-[1rem] border dark:border-pdclr13 shadow-sm relative group">
                  <button type="button" onClick={() => setActaData((v: ActaData) => ({ ...v, temas: v.temas.filter((_: TemaData, idx: number)=>idx!==i)}))} className="absolute top-3 right-2 text-pclr4 dark:text-pdclr4 font-bold opacity-60 hover:opacity-100">✕</button>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <div className="md:col-span-3 space-y-2">
                      <input placeholder="TÍTULO DEL TEMA" value={t.titulo} onChange={e => { const nt = [...actaData.temas]; nt[i].titulo = e.target.value; setActaData({...actaData, temas: nt}); }} className="w-full bg-transparent border-b-2 border-pclr13 dark:border-pdclr13 font-bold text-[1.1em] pb-1 uppercase outline-none" />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <textarea placeholder="Descripción / Agenda..." value={t.descripcion} onChange={e => { const nt = [...actaData.temas]; nt[i].descripcion = e.target.value; setActaData({...actaData, temas: nt}); }} className="w-full p-3 rounded-[0.5em] border dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 h-24 text-[1em] font-bold" />
                        <textarea placeholder="Conclusiones / Decisiones..." value={t.conclusiones} onChange={e => { const nt = [...actaData.temas]; nt[i].conclusiones = e.target.value; setActaData({...actaData, temas: nt}); }} className="w-full p-3 rounded-[0.5em] border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 border border-pclr6 dark:border-pdclr6 h-24 text-[1em] font-bold text-pclr4 dark:text-pdclr4" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="p-2 bg-pclr1 dark:bg-pdclr1 rounded-[0.5em] border dark:border-pdclr13">
                        <label className="text-[0.8em] uppercase opacity-60 font-bold">Duración Est.</label>
                        <input type="number" value={t.duracion_estimada} onChange={e => { const nt = [...actaData.temas]; nt[i].duracion_estimada = parseInt(e.target.value) || 0; setActaData({...actaData, temas: nt}); }} className="w-full bg-transparent dark:bg-pdclr3 font-bold" />
                      </div>
                      <div className="p-2 bg-pclr1 dark:bg-pdclr1 rounded-[0.5em] border dark:border-pdclr13">
                        <label className="text-[0.8em] uppercase opacity-60 font-bold">Duración Real</label>
                        <input type="number" value={t.duracion_real} onChange={e => { const nt = [...actaData.temas]; nt[i].duracion_real = parseInt(e.target.value) || 0; setActaData({...actaData, temas: nt}); }} className="w-full bg-transparent dark:bg-pdclr3 font-bold" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setActaData((v: ActaData) => ({ ...v, temas: [...v.temas, { titulo: '', descripcion: '', conclusiones: '', duracion_estimada: 15, duracion_real: 15 }] }))} className="w-full py-3 border-2 border-dashed border-pclr6 text-pclr6 rounded-[1rem] font-bold uppercase text-[1em] hover:bg-pclr6 hover:text-white dark:hover:text-white transition-colors cursor-pointer">+ Añadir Punto de Tabla</button>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="font-bold uppercase text-[1em] opacity-40 border-b pb-2 tracking-widest font-slab text-pclr4 dark:text-pdclr4">Acuerdos y Tareas</h3>
            <div className="space-y-4">
              {actaData.acuerdos.map((a: AcuerdoData, i: number) => (
                <div key={i} className="p-3 bg-pclr3 dark:bg-pdclr3 rounded-[1rem] border border-pclr14/40 dark:border-pdclr14/40 relative group grid grid-cols-1 md:grid-cols-4 gap-2 shadow-sm">
                  <button type="button" onClick={() => setActaData((v: ActaData) => ({ ...v, acuerdos: v.acuerdos.filter((_: AcuerdoData, idx: number)=>idx!==i)}))} className="absolute top-4 right-6 text-pclr4 dark:text-pdclr4 font-bold opacity-60 hover:opacity-100 hover:text-pclr14 transition-colors font-display">✕</button>
                  <div className="md:col-span-2 space-y-3 font-bold">
                    <input placeholder="¿QUÉ SE HARÁ?" value={a.titulo} onChange={e => { const na = [...actaData.acuerdos]; na[i].titulo = e.target.value; setActaData({...actaData, acuerdos: na}); }} className="w-full bg-transparent border-b-2 border-pclr14 text-pclr4 dark:text-pdclr4 font-bold text-[1em] pb-1 uppercase outline-none placeholder:text-pclr4/50 dark:placeholder:text-pdclr4/50" />
                    <textarea placeholder="Detalles de la tarea..." value={a.descripcion} onChange={e => { const na = [...actaData.acuerdos]; na[i].descripcion = e.target.value; setActaData({...actaData, acuerdos: na}); }} className="w-full p-2 rounded-lg border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 text-[1em] font-bold h-16 placeholder:text-pclr4/50 dark:placeholder:text-pdclr4/50" />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-[0.8em] uppercase font-bold text-pclr4/70 dark:text-pdclr4/70">Responsable</label>
                      <select value={a.responsable_id || ''} onChange={e => { const na = [...actaData.acuerdos]; na[i].responsable_id = e.target.value; setActaData({...actaData, acuerdos: na}); }} className="w-full p-2 rounded-[0.5em] border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 text-[0.8em] uppercase font-bold">
                        <option value="">Seleccionar...</option>
                        {allMiembros.map(m => (<option key={m.id} value={m.id}>{m.nombres} {m.apellidos}</option>))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[0.8em] uppercase font-bold text-pclr4/70 dark:text-pdclr4/70">Plazo</label>
                        <input type="date" value={a.fecha_compromiso} onChange={e => { const na = [...actaData.acuerdos]; na[i].fecha_compromiso = e.target.value; setActaData({...actaData, acuerdos: na}); }} className="w-full p-2 rounded-[0.5em] border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 text-[0.8em] font-bold" />
                      </div>
                      <div>
                        <label className="text-[0.8em] uppercase font-bold text-pclr4/70 dark:text-pdclr4/70">Prioridad</label>
                        <select value={a.prioridad} onChange={e => { const na = [...actaData.acuerdos]; na[i].prioridad = e.target.value; setActaData({...actaData, acuerdos: na}); }} className="w-full p-2 rounded-[0.5em] border border-pclr13 dark:border-pdclr13 bg-pclr1 dark:bg-pdclr1 text-pclr4 dark:text-pdclr4 text-[0.8em] uppercase font-bold">
                          {PRIORIDADES.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <input 
                        type="checkbox" 
                        id={`grupal-${i}`}
                        checked={!!a.es_actividad_grupal} 
                        onChange={e => { const na = [...actaData.acuerdos]; na[i].es_actividad_grupal = e.target.checked; setActaData({...actaData, acuerdos: na}); }} 
                        className="w-4 h-4 rounded border-pclr13 dark:border-pdclr13 text-pclr14 dark:text-pdclr14 focus:ring-pclr14 cursor-pointer"
                      />
                      <label htmlFor={`grupal-${i}`} className="text-[0.8em] font-black uppercase text-pclr4 dark:text-pdclr4 cursor-pointer">
                        ¿Actividad Grupal? 👥
                      </label>
                    </div>
                    {a.es_actividad_grupal && (
                      <div className="mt-2">
                        <SelectorFichasActividad
                          selectedIds={fichasPorAcuerdo[i] || []}
                          onChange={(ids) => setFichasPorAcuerdo(prev => ({ ...prev, [i]: ids }))}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setActaData((v: ActaData) => ({ ...v, acuerdos: [...v.acuerdos, { titulo: '', descripcion: '', responsable_id: '', fecha_compromiso: '', prioridad: 'Media' }] }))} className="w-full py-4 border-2 border-dashed border-pclr14 text-pclr4 dark:text-pdclr4 rounded-[1rem] font-bold uppercase text-[1em] hover:bg-pclr14 hover:text-white dark:hover:text-white transition-colors cursor-pointer">+ Añadir Compromiso</button>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="font-bold uppercase text-[0.8em] opacity-40 border-b pb-2 tracking-widest font-slab">Cierre de Sesión</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-1">
                <label className="text-[0.8em] uppercase font-bold opacity-60">Próxima Reunión</label>
                <input type="date" value={actaData.proxima_reunion} onChange={e => setActaData({...actaData, proxima_reunion: e.target.value})} className="w-full p-3 rounded-xl border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 font-bold" />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-[0.8em] uppercase font-bold opacity-60">Observaciones Finales</label>
                <textarea placeholder="Comentarios de cierre..." value={actaData.observaciones_finales} onChange={e => setActaData({...actaData, observaciones_finales: e.target.value})} className="w-full p-2 rounded-xl border dark:border-pdclr13 bg-pclr3 dark:bg-pdclr3 h-24 text-[1em] font-bold" />
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-8 border-t">
            <button type="submit" disabled={saving} className="flex-1 py-4 bg-clr4 dark:bg-dclr4 text-white uppercase rounded-2xl shadow-xl font-inika font-bold tracking-widest text-[1em] hover:brightness-110 active:scale-95 transition-all">
              {saving ? '⌛ PROCESANDO...' : editingActa ? '💾 ACTUALIZAR LIBRO' : '💾 GUARDAR ACTA'}
            </button>
            <button type="button" onClick={onClose} className="px-10 py-4 bg-pclr3 dark:bg-pdclr3 rounded-[1em] font-bold uppercase tracking-widest text-[1em]">CANCELAR</button>
          </div>
        </form>
      </div>
    </div>
  )
}
