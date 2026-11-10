'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { useDashboardContext } from '@/contexts/DashboardContext'

const DashCiclosOtros = dynamic(() => import('@/components/dashboard/sp_ciclo_otras_unidades'), { ssr: false })

export default function CicloOtrasUnidadesPage() {
  const router = useRouter()
  const { perfil, directivo, loading } = useDashboardContext()

  useEffect(() => {
    if (!loading && !directivo) {
      router.replace('/panel/ciclo/activo')
    }
  }, [loading, directivo, router])

  if (loading) {
    return <div className="p-20 text-center font-body text-pclr7 dark:text-pdclr7 italic tracking-widest uppercase text-[0.8em]">Cargando...</div>
  }

  if (!perfil || !directivo) return null

  return <DashCiclosOtros perfil={perfil} />
}
