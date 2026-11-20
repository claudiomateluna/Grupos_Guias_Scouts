'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { useDashboardContext } from '@/contexts/DashboardContext'
import { supabase } from '@/lib/supabase'
import type { Perfil, Acta } from '@/types'
import { toast } from 'sonner'

const DashActas = dynamic(() => import('@/components/dashboard/p_actas'), { ssr: false })
const DashModActaCrear = dynamic(() => import('@/components/dashboard/actas/mod_actas_crear'), { ssr: false })
const DashModActaVer = dynamic(() => import('@/components/dashboard/actas/mod_actas_ver'), { ssr: false })

export default function ActasPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { perfil, fetchProfile, loading: ctxLoading } = useDashboardContext()
  
  const modal = searchParams.get('modal')
  const modalId = searchParams.get('id')
  
  const [actas, setActas] = useState<Acta[]>([])
  const [loading, setLoading] = useState(true)
  
  // Modal states
  const [isModCrearOpen, setIsModCrearOpen] = useState(false)
  const [editingActa, setEditingActa] = useState<any>(null)
  
  const [isModVerOpen, setIsModVerOpen] = useState(false)
  const [viewingActa, setViewingActa] = useState<any>(null)

  const closeModal = useCallback(() => {
    setIsModCrearOpen(false)
    setIsModVerOpen(false)
    setEditingActa(null)
    setViewingActa(null)
    router.replace('/panel/actas')
  }, [router])

  const fetchData = useCallback(async () => {
    if (!perfil?.id) return
    try {
      const { data } = await supabase
        .from('actas')
        .select(`
          *,
          unidades(nombre),
          acta_temas(*),
          acta_firmas(*),
          acta_acuerdos(*, responsable:perfiles!acta_acuerdos_responsable_id_fkey(id, nombres, apellidos)),
          acta_participantes(*, perfiles(id, nombres, apellidos, rut, rol_id))
        `)
        .order('fecha', { ascending: false })

      const mapped = (data || []).map((a: any) => ({
        ...a,
        temas: a.acta_temas || [],
        acuerdos: (a.acta_acuerdos || []).map((ac: any) => ({
          ...ac,
          responsable: ac.responsable || null
        })),
        participantes: a.acta_participantes || [],
        firmas: a.acta_firmas || [],
        mi_firma: a.acta_firmas?.find((f: any) => f.perfil_id === perfil?.id) || null
      }))
      setActas(mapped as Acta[])
    } catch (err) {
      console.error('Error fetching actas:', err)
    } finally {
      setLoading(false)
    }
  }, [perfil?.id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Handle modal query params
  useEffect(() => {
    if (!perfil) return

    if (modal === 'nueva') {
      setEditingActa(null)
      setIsModCrearOpen(true)
    } else if (modal === 'ver' && modalId) {
      const acta = actas.find(a => a.id === modalId)
      if (acta) {
        setViewingActa(acta)
        setIsModVerOpen(true)
      }
    } else {
      // Close all modals when no modal query param
      setIsModCrearOpen(false)
      setIsModVerOpen(false)
    }
  }, [modal, modalId, actas, perfil])

  const loadActaDetails = async (acta: any) => {
    setViewingActa(acta)
    setIsModVerOpen(true)
  }

  const handleSignActa = async (actaId: string) => {
    if (!perfil?.id) return
    try {
      const { error } = await supabase
        .from('acta_firmas')
        .update({
          firmado: true,
          fecha_firma: new Date().toISOString()
        })
        .eq('acta_id', actaId)
        .eq('perfil_id', perfil.id)

      if (error) throw error
      toast.success('Acta firmada correctamente')
      await fetchData()
    } catch (err: unknown) {
      toast.error('Error al firmar acta: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  if (ctxLoading || loading) {
    return <div className="p-20 text-center font-body text-pclr7 dark:text-pdclr7 italic tracking-widest uppercase text-[0.8em]">Cargando...</div>
  }

  if (!perfil) return null

  return (
    <div className="animate-in fade-in duration-500">
      <DashActas
        actas={actas}
        perfil={perfil}
        onNuevaActa={() => router.push('/panel/actas?modal=nueva')}
        onEditActa={(a) => { setEditingActa(a); setIsModCrearOpen(true) }}
        onSign={handleSignActa}
        onVerActa={loadActaDetails}
        onDelete={async (actaId) => { /* TODO */ }}
      />

      {/* Modales */}
      <DashModActaCrear isOpen={isModCrearOpen} onClose={closeModal} perfil={perfil} miembrosUnidad={[]} onSuccess={() => { fetchData(); fetchProfile(); closeModal() }} editingActa={editingActa} />
      <DashModActaVer isOpen={isModVerOpen} onClose={closeModal} acta={viewingActa} perfil={perfil} onActaUpdated={fetchData} />
    </div>
  )
}
