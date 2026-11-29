'use client'

import dynamic from 'next/dynamic'
import { useDashboardContext } from '@/contexts/DashboardContext'

const DashCicloHistorial = dynamic(() => import('@/components/dashboard/sp_ciclo_historial'), { ssr: false })

export default function CicloHistorialPage() {
  const { perfil, loading, unidadActiva } = useDashboardContext()

  if (loading) {
    return <div className="p-20 text-center font-body text-pclr4/70 dark:text-pdclr4/70 font-black italic tracking-widest uppercase text-[0.85em]">Cargando...</div>
  }

  if (!perfil) return null

  const activeUnidadId = (unidadActiva?.id ?? perfil?.unidad_id) ?? undefined

  return <DashCicloHistorial perfil={perfil} unidadId={activeUnidadId} />
}
