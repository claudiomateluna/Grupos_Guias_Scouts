'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useDashboardContext } from '@/contexts/DashboardContext'

export default function CampamentosPage() {
  const router = useRouter()
  const pathname = usePathname()
  const { loading } = useDashboardContext()

  useEffect(() => {
    if (pathname === '/panel/campamentos') {
      router.replace('/panel/campamentos/presupuesto')
    }
  }, [pathname, router])

  if (loading) {
    return (
      <div className="p-20 text-center font-body text-pclr7 dark:text-pdclr7 italic tracking-widest uppercase text-[0.8em]">
        Cargando preparaciones de campamento...
      </div>
    )
  }

  return null
}
