'use client'

import dynamic from 'next/dynamic'
import { useDashboardContext } from '@/contexts/DashboardContext'

const DashCiclo = dynamic(() => import('@/components/dashboard/sp_ciclo_activo'), { ssr: false })

export default function CicloActivoPage() {
  const { perfil, loading, unidadActiva } = useDashboardContext()

  if (loading) {
    return <div className="p-20 text-center font-body text-pclr7 dark:text-pdclr7 italic tracking-widest uppercase text-[0.8em]">Cargando...</div>
  }

  if (!perfil) return null

  const activeUnidadId = (unidadActiva?.id ?? perfil?.unidad_id) ?? undefined

  return <DashCiclo perfil={perfil} unidadId={activeUnidadId} />
}
